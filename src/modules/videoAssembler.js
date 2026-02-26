import { exec } from 'child_process';
import { promisify } from 'util';
import { join } from 'path';
import { config, getEnvWithFFmpeg } from '../config.js';

const execAsync = promisify(exec);

/**
 * Get the duration of an audio file using ffprobe.
 */
async function getAudioDuration(audioPath) {
    try {
        const { stdout } = await execAsync(
            `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`,
            { timeout: 10000, env: getEnvWithFFmpeg() }
        );
        return parseFloat(stdout.trim()) || config.video.sceneDurationSec;
    } catch {
        return config.video.sceneDurationSec;
    }
}

/**
 * Create a single scene clip by combining image and audio.
 */
async function createSceneClip(scene, index, tempDir) {
    const { imagePath, audioPath, narration } = scene;
    const outputPath = join(tempDir, `clip_${index}.mp4`);
    const duration = await getAudioDuration(audioPath);

    // FFmpeg drawtext escaping is notoriously difficult. 
    // We'll use a safer approach for Windows font paths and text.
    const fontPath = 'C\\:/Windows/Fonts/arial.ttf';

    // Clean text: remove characters that break drawtext easily
    const cleanText = narration
        .replace(/:/g, '')
        .replace(/'/g, '')
        .replace(/"/g, '')
        .replace(/\\/g, '');

    const wrappedText = wrapText(cleanText, 35);
    const escapedText = wrappedText
        .replace(/%/g, '\\\\\\%')
        .replace(/:/g, '\\\\:');

    const zoomSpeed = 0.0004;
    const filterComplex = [
        `[0:v]scale=8000:-1,zoompan=z='min(zoom+${zoomSpeed},1.15)':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${Math.ceil(duration * config.video.fps)}:s=${config.video.width}x${config.video.height}:fps=${config.video.fps}[zoomed]`,
        `[zoomed]drawbox=y=ih*0.75:w=iw:h=ih*0.25:color=black@0.6:t=fill[darkened]`,
        `[darkened]drawtext=fontfile='${fontPath}':text='${escapedText}':fontsize=42:fontcolor=white:borderw=3:bordercolor=black:x=(w-text_w)/2:y=h*0.82:line_spacing=10[final]`,
    ].join(';');

    const cmd = `ffmpeg -y -loop 1 -i "${imagePath}" -i "${audioPath}" -filter_complex "${filterComplex}" -map "[final]" -map 1:a -c:v libx264 -preset fast -crf 18 -c:a aac -b:a 192k -shortest -t ${duration + 0.5} -pix_fmt yuv420p "${outputPath}"`;

    try {
        await execAsync(cmd, {
            timeout: 180000,
            env: getEnvWithFFmpeg(),
            maxBuffer: 1024 * 1024 * 64
        });
        return { outputPath, duration };
    } catch (error) {
        console.error(`   ⚠️  FFmpeg effects failed for scene ${index}, using simple mode: ${error.message}`);
        const simpleCmdFilter = `[0:v]scale=${config.video.width}x${config.video.height}:force_original_aspect_ratio=decrease,pad=${config.video.width}:${config.video.height}:(ow-iw)/2:(oh-ih)/2[v]`;
        const simpleCmd = `ffmpeg -y -loop 1 -i "${imagePath}" -i "${audioPath}" -filter_complex "${simpleCmdFilter}" -map "[v]" -map 1:a -c:v libx264 -preset fast -crf 18 -c:a aac -shortest -t ${duration + 0.5} -pix_fmt yuv420p "${outputPath}"`;
        await execAsync(simpleCmd, {
            timeout: 120000,
            env: getEnvWithFFmpeg(),
            maxBuffer: 1024 * 1024 * 64
        });
        return { outputPath, duration };
    }
}

/**
 * Concatenate all scene clips into one final video.
 */
async function concatenateClips(clips, finalPath) {
    const { writeFile, unlink } = await import('fs/promises');
    const concatFilePath = join(config.paths.temp, 'concat_list.txt');

    const concatContent = clips
        .map((clip) => `file '${clip.outputPath.replace(/'/g, "'\\''")}'`)
        .join('\n');

    await writeFile(concatFilePath, concatContent);

    try {
        const joinedPath = join(config.paths.temp, 'joined.mp4');
        const concatCmd = `ffmpeg -y -f concat -safe 0 -i "${concatFilePath}" -c:v libx264 -preset fast -crf 18 -c:a aac -b:a 192k -pix_fmt yuv420p "${joinedPath}"`;
        await execAsync(concatCmd, {
            timeout: 300000,
            env: getEnvWithFFmpeg(),
            maxBuffer: 1024 * 1024 * 64
        });
        return joinedPath;
    } finally {
        try { await unlink(concatFilePath); } catch { }
    }
}

/**
 * Mix background music with the narrated video.
 */
async function mixBackgroundMusic(joinedPath, totalDuration, finalPath) {
    const musicPath = join(config.paths.temp, 'background_ambient.aac');

    try {
        const musicCmd = `ffmpeg -y -f lavfi -i "sine=frequency=85:duration=${totalDuration + 2}" -f lavfi -i "sine=frequency=127:duration=${totalDuration + 2}" -f lavfi -i "sine=frequency=170:duration=${totalDuration + 2}" -filter_complex "[0:a][1:a][2:a]amix=inputs=3:duration=longest,lowpass=f=200,volume=0.08,afade=t=in:st=0:d=2,afade=t=out:st=${totalDuration - 2}:d=2[bg]" -map "[bg]" -c:a aac -b:a 128k "${musicPath}"`;
        await execAsync(musicCmd, {
            timeout: 120000,
            env: getEnvWithFFmpeg(),
            maxBuffer: 1024 * 1024 * 16
        });

        const mixCmd = `ffmpeg -y -i "${joinedPath}" -i "${musicPath}" -filter_complex "[0:a]volume=1.0[narration];[1:a]volume=0.15[music];[narration][music]amix=inputs=2:duration=shortest[aout]" -map 0:v -map "[aout]" -c:v copy -c:a aac -b:a 192k -shortest "${finalPath}"`;
        await execAsync(mixCmd, {
            timeout: 180000,
            env: getEnvWithFFmpeg(),
            maxBuffer: 1024 * 1024 * 32
        });
    } catch (error) {
        console.log(`   ⚠️  Background music failed, using video as-is: ${error.message}`);
        const { copyFile } = await import('fs/promises');
        await copyFile(joinedPath, finalPath);
    }
}

/**
 * Main orchestrator for video assembly.
 */
export async function assembleVideo(assemblyData, script) {
    console.log('🎬 Assembling video scenes...');
    const tempDir = config.paths.temp;
    const finalVideoPath = join(config.paths.output, 'final_video.mp4');

    const clips = [];
    for (let i = 0; i < assemblyData.length; i++) {
        console.log(`   🎞️  Processing scene ${i + 1}/${assemblyData.length}...`);
        try {
            const clip = await createSceneClip(assemblyData[i], i + 1, tempDir);
            clips.push(clip);
        } catch (e) {
            console.error(`   ❌ Fatal error processing scene ${i + 1}: ${e.message}`);
            throw e;
        }
    }

    console.log('   🔗 Joining clips...');
    const joinedPath = await concatenateClips(clips, finalVideoPath);

    const totalDuration = clips.reduce((acc, curr) => acc + curr.duration, 0);
    console.log('   🎵 Mixing background music...');
    await mixBackgroundMusic(joinedPath, totalDuration, finalVideoPath);

    return finalVideoPath;
}

/**
 * Simple helper to wrap text to multiple lines.
 */
function wrapText(text, maxLineLength) {
    const words = text.split(' ');
    let lines = [];
    let currentLine = [];

    words.forEach((word) => {
        if (currentLine.join(' ').length + word.length + 1 <= maxLineLength) {
            currentLine.push(word);
        } else {
            lines.push(currentLine.join(' '));
            currentLine = [word];
        }
    });
    lines.push(currentLine.join(' '));
    return lines.join('\\n'); // Use escaped newline for FFmpeg
}
