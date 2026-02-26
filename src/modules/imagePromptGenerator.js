import { config } from '../config.js';

/**
 * Converts scene visual descriptions into optimized Pollinations.ai prompts.
 * Simplified VERSION: Uses the visual description from the script directly
 * to avoid unreliable LLM calls during this stage.
 * Returns an array of { sceneNumber, prompt, originalPrompt }
 */
export async function generateImagePrompts(script) {
    console.log('🎨 Preparing image prompts (Simplified Mode)...');

    const enhancedPrompts = script.scenes.map((s) => {
        // Clean up the visual description
        const cleanDesc = s.visualDescription
            .replace(/Scene \d+: /i, '')
            .replace(/[^\w\s.,!?;:'"\\-]/g, '');

        return {
            sceneNumber: s.sceneNumber,
            // Combine with our premium 3D style prefixes/suffixes
            prompt: `${config.style.imagePrefix} ${cleanDesc} ${config.style.imageSuffix}`,
            originalPrompt: s.visualDescription,
        };
    });

    console.log(`✅ Prepared ${enhancedPrompts.length} image prompts`);
    return enhancedPrompts;
}
