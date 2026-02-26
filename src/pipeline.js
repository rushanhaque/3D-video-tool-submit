import { mkdir } from 'fs/promises';
import { config } from './config.js';
import { generateIdea } from './modules/ideaGenerator.js';
import { writeScript } from './modules/scriptWriter.js';
import { generateImagePrompts } from './modules/imagePromptGenerator.js';
import { generateImages } from './modules/imageGenerator.js';
import { generateNarration } from './modules/narrationGenerator.js';
import { assembleVideo } from './modules/videoAssembler.js';

/**
 * ╔══════════════════════════════════════════════════════════════╗
 * ║   3D Video Creation Pipeline — Zack D. Films Style          ║
 * ║   Fully automated: Idea → Script → Images → Voice → Video   ║
 * ║   100% Free — No API keys required!                         ║
 * ╚══════════════════════════════════════════════════════════════╝
 */
export async function runPipeline(onProgress = (msg) => console.log(msg)) {
    const startTime = Date.now();

    onProgress('🎬 Initializing 3D Video Pipeline...');

    // Ensure output directories exist
    await mkdir(config.paths.output, { recursive: true });
    await mkdir(config.paths.images, { recursive: true });
    await mkdir(config.paths.audio, { recursive: true });
    await mkdir(config.paths.temp, { recursive: true });

    try {
        // ╔═══ STAGE 1: IDEA GENERATION ═══╗
        onProgress('🧠 Generating viral video ideas...');
        const idea = await generateIdea();
        onProgress(`📌 Selected: ${idea.title}`);

        // ╔═══ STAGE 2: SCRIPT WRITING ═══╗
        onProgress('📝 Writing dramatic script...');
        const script = await writeScript(idea);
        onProgress(`📌 Script ready: ${script.scenes.length} scenes`);

        // ╔═══ STAGE 3: IMAGE PROMPT GENERATION ═══╗
        onProgress('🎨 Crafting 3D CGI visual prompts...');
        const imagePrompts = await generateImagePrompts(script);

        // ╔═══ STAGE 4: IMAGE GENERATION ═══╗
        onProgress('🖼️  Generating 3D scenes (Pollinations)...');
        const images = await generateImages(imagePrompts);

        // ╔═══ STAGE 5: NARRATION GENERATION ═══╗
        onProgress('🎙️  Generating narration (Edge TTS)...');
        const narrations = await generateNarration(script);

        // ╔═══ STAGE 6: VIDEO ASSEMBLY ═══╗
        onProgress('🎬 Assembling final 3D video (FFmpeg)...');

        // Combine data for assembly
        const assemblyData = script.scenes.map((scene) => {
            const img = images.find((i) => i.sceneNumber === scene.sceneNumber);
            const nar = narrations.find((n) => n.sceneNumber === scene.sceneNumber);
            return {
                sceneNumber: scene.sceneNumber,
                imagePath: img?.imagePath,
                audioPath: nar?.audioPath,
                narration: scene.narration,
                duration: scene.duration || config.video.sceneDurationSec,
            };
        });

        const videoPath = await assembleVideo(assemblyData, script);

        // ╔═══ DONE ═══╗
        const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
        onProgress(`✅ PIPELINE COMPLETE in ${elapsed}s!`);

        // Save pipeline metadata
        const metadata = {
            title: script.title,
            idea,
            script,
            imagePrompts: imagePrompts.map((p) => p.originalPrompt),
            generatedAt: new Date().toISOString(),
            elapsedSeconds: parseFloat(elapsed),
            videoPath,
        };

        const { writeFile } = await import('fs/promises');
        await writeFile(
            `${config.paths.output}/pipeline_metadata.json`,
            JSON.stringify(metadata, null, 2)
        );

        return { videoPath, metadata };
    } catch (error) {
        onProgress(`❌ Error: ${error.message}`);
        console.error(error.stack);
        throw error;
    }
}
