import axios from 'axios';

async function test(url) {
    console.log('Testing:', url);
    try {
        const response = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000 });
        const head = Buffer.from(response.data).toString('utf8', 0, 50);
        if (head.includes('<!DOCTYPE')) {
            console.log('❌ Fail (HTML)');
        } else {
            console.log('✅ Success:', response.status);
        }
    } catch (e) { console.log('❌ Fail:', e.message); }
}

await test('https://image.pollinations.ai/prompt/cat');
await test('https://pollinations.ai/p/cat');
await test('https://text.pollinations.ai/cat'); // No, that's text
