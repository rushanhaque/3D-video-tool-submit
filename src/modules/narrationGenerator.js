import { exec } from 'child_process';
import { promisify } from 'util';
import { mkdir, access } from 'fs/promises';
import { join } from 'path';
import { config, getEnvWithFFmpeg } from '../config.js';

const execAsync = promisify(exec);

/**
 * Generate narration audio for each scene using Edge TTS (free, no API key).
 * Returns array of { sceneNumber, audioPath, narration }
 */
export async function generateNarration(script) {
    console.log('🎙️  Generating narration via Edge TTS...');

    await mkdir(config.paths.audio, { recursive: true });

    const results = [];

    for (const scene of script.scenes) {
        const audioPath = join(config.paths.audio, `scene_${scene.sceneNumber}.mp3`);

        // Clean narration text
        const cleanText = scene.narration
            .replace(/"/g, '\\"')
            .replace(/'/g, "'")
            .replace(/[^\w\s.,!?;:'"\\-]/g, '');

        const cmd = `edge-tts --voice "${config.tts.voice}" --rate="${config.tts.rate}" --pitch="${config.tts.pitch}" --text "${cleanText}" --write-media "${audioPath}"`;

        try {
            console.log(`   🎬 Scene ${scene.sceneNumber}: "${scene.narration.substring(0, 50)}..."`);
            await execAsync(cmd, { timeout: 45000 });
            console.log(`   ✅ Scene ${scene.sceneNumber}: Audio saved`);
            results.push({
                sceneNumber: scene.sceneNumber,
                audioPath,
                narration: scene.narration,
            });
        } catch (error) {
            console.error(`   ❌ Scene ${scene.sceneNumber}: TTS failed — ${error.message}`);
            try {
                const silentCmd = `ffmpeg -y -f lavfi -i anullsrc=r=44100:cl=mono -t ${scene.duration || config.video.sceneDurationSec} -q:a 9 "${audioPath}"`;
                await execAsync(silentCmd, {
                    timeout: 20000,
                    env: getEnvWithFFmpeg(),
                    maxBuffer: 1024 * 1024 * 5
                });
                console.log(`   ⚠️  Scene ${scene.sceneNumber}: Using silent fallback`);
                results.push({
                    sceneNumber: scene.sceneNumber,
                    audioPath,
                    narration: scene.narration,
                });
            } catch (fallbackErr) {
                throw new Error(`TTS and fallback both failed for scene ${scene.sceneNumber}: ${fallbackErr.message}`);
            }
        }
    }

    console.log(`✅ All ${results.length} narration clips generated`);
    return results;
}
