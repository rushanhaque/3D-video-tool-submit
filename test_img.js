import axios from 'axios';
import { writeFile } from 'fs/promises';

async function test(url) {
    console.log('Testing:', url);
    try {
        const response = await axios.get(url, {
            responseType: 'arraybuffer',
            timeout: 30000,
        });
        console.log('✅ Success:', response.status);
        await writeFile('test.png', response.data);
    } catch (e) {
        console.log('❌ Fail:', e.response?.status || e.message);
    }
}

// Default
await test('https://image.pollinations.ai/prompt/a%20happy%20cat?width=1080&height=1920');
// No params
await test('https://image.pollinations.ai/prompt/a%20happy%20cat');
// Different domain
await test('https://pollinations.ai/p/a%20happy%20cat?width=1080&height=1920');
