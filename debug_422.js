import axios from 'axios';

const url = 'https://text.pollinations.ai/openai/chat/completions';

async function testParam(name, value, otherBody = {}) {
    console.log(`Testing ${name}: ${JSON.stringify(value)}...`);
    try {
        const r = await axios.post(url, {
            model: 'openai',
            messages: [{ role: 'user', content: 'Say hi' }],
            [name]: value,
            ...otherBody
        }, { timeout: 20000 });
        console.log(`✅ Success: ${r.status}`);
    } catch (e) {
        console.log(`❌ Fail: ${e.response?.status} - ${JSON.stringify(e.response?.data)}`);
    }
    await new Promise(r => setTimeout(r, 10000)); // 10s delay to avoid 429
}

async function run() {
    await testParam('seed', 42);
    await testParam('seed', Date.now());
    await testParam('max_tokens', 2048);
    await testParam('max_tokens', 512);
    await testParam('temperature', 0.8);
    await testParam('json_mode', true); // some use json_mode
    await testParam('response_format', { type: 'json_object' });
}

run();
