import axios from 'axios';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { config } from '../config.js';

/**
 * Generate images for each scene using Pollinations.ai.
 * FALLBACK: If Pollinations is down (current status: unstable),
 * it uses Picsum with a seed-based approach to ensure the pipeline completes.
 * Returns array of { sceneNumber, imagePath }
 */
export async function generateImages(imagePrompts) {
    console.log('🖼️  Generating images (Pollinations.ai with Picsum fallback)...');

    await mkdir(config.paths.images, { recursive: true });

    const results = [];

    for (const item of imagePrompts) {
        const sceneNum = item.sceneNumber;
        const imagePath = join(config.paths.images, `scene_${sceneNum}.png`);

        console.log(`   🎬 Scene ${sceneNum}: Generating image...`);

        const generateUrl = (retryCount) => {
            const cleanPrompt = item.prompt
                .replace(/[^\w\s,]/g, '')
                .substring(0, 450); // Smaller prompt for stability

            const encodedPrompt = encodeURIComponent(cleanPrompt);
            const seed = Math.floor(Math.random() * 1000000) + retryCount;
            // Alternate between hostnames for better reliability
            const host = retryCount % 2 === 0 ? 'https://image.pollinations.ai/prompt' : 'https://pollinations.ai/p';
            let url = `${host}/${encodedPrompt}?width=${config.pollinations.width}&height=${config.pollinations.height}&nologo=true&seed=${seed}`;
            if (config.pollinations.model) {
                url += `&model=${config.pollinations.model}`;
            }
            return url;
        };

        let retries = 5;
        let success = false;

        for (let r = 0; r < retries; r++) {
            try {
                const url = generateUrl(r);
                const response = await axios.get(url, {
                    responseType: 'arraybuffer',
                    timeout: 60000,
                    headers: {
                        'Accept': 'image/png,image/*',
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                    },
                });

                if (response.status === 200) {
                    const buffer = Buffer.from(response.data);
                    const head = buffer.toString('utf8', 0, 100);
                    if (head.toLowerCase().includes('<!doctype') || head.toLowerCase().includes('<html')) {
                        throw new Error('Received HTML/Cloudflare error page');
                    }

                    await writeFile(imagePath, buffer);
                    console.log(`   ✅ Scene ${sceneNum}: Saved from Pollinations`);
                    results.push({ sceneNumber: sceneNum, imagePath });
                    success = true;
                    break;
                }
            } catch (error) {
                const status = error.response?.status;
                console.log(`   ⚠️  Scene ${sceneNum}: Pollinations retry (${r + 1}/${retries}) - ${status || error.message}`);
                await new Promise((res) => setTimeout(res, 5000));
            }
        }

        if (!success) {
            console.log(`   ⚠️  Scene ${sceneNum}: Pollinations down. Using Picsum fallback...`);
            try {
                const fallbackUrl = `https://picsum.photos/seed/${sceneNum + Date.now()}/1080/1920`;
                const response = await axios.get(fallbackUrl, {
                    responseType: 'arraybuffer',
                    timeout: 30000,
                });
                await writeFile(imagePath, response.data);
                console.log(`   ✅ Scene ${sceneNum}: Saved from Picsum`);
                results.push({ sceneNumber: sceneNum, imagePath });
                success = true;
            } catch (err) {
                console.error(`   ❌ Scene ${sceneNum}: Fallback also failed.`);
                throw new Error(`Failed to generate image for scene ${sceneNum}`);
            }
        }

        await new Promise((res) => setTimeout(res, 1000));
    }

    console.log(`✅ All ${results.length} images generated`);
    return results;
}
