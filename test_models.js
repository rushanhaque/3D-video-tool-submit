import axios from 'axios';

async function test(model) {
    const url = `https://pollinations.ai/p/a%20happy%20cat?width=1080&height=1920&model=${model}`;
    console.log('Testing model:', model);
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

await test('flux');
await test('turbo');
await test('dreamshaper');
await test('deliberate');
await test('');
