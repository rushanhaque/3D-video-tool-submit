import axios from 'axios';

// Quick debug test for keyless LLMs
async function test() {
    // ── Test 0: Ollama (Local) ──
    console.log('Test 0: Local Ollama (qwen2.5-coder:7b)...');
    try {
        const r0 = await axios.post('http://localhost:11434/api/chat', {
            model: 'qwen2.5-coder:7b',
            messages: [{ role: 'user', content: 'Say hello' }],
            stream: false
        }, { timeout: 10000 });
        console.log('✅ Status:', r0.status, 'Content:', r0.data?.message?.content);
    } catch (e) {
        console.log('❌ Ollama not responding or model missing. Error:', e.message);
        console.log('   (Make sure Ollama is running and qwen2.5-coder:7b is pulled)');
    }

    const url = 'https://text.pollinations.ai/openai/chat/completions';

    // ── Test 1: Simple Pollinations ──
    console.log('\nTest 1: Simple Pollinations request...');
    try {
        const r1 = await axios.post(url, {
            model: 'openai',
            messages: [{ role: 'user', content: 'Say hello' }],
            seed: 42,
        }, { timeout: 30000 });
        console.log('✅ Status:', r1.status, 'Content:', r1.data?.choices?.[0]?.message?.content?.substring(0, 100));
    } catch (e) {
        console.log('❌ Pollinations failed:', e.message, e.response?.status);
    }

    // ── Test 2: Complex Prompt ──
    console.log('\nTest 2: Complex prompt (Idea generation style)...');
    try {
        const r2 = await axios.post(url, {
            model: 'openai',
            messages: [
                { role: 'system', content: 'You are a scriptwriter.' },
                { role: 'user', content: 'Return JSON: {"title": "Test Video"}' }
            ],
            seed: Date.now(),
        }, { timeout: 30000 });
        console.log('✅ Status:', r2.status, 'Content:', r2.data?.choices?.[0]?.message?.content);
    } catch (e) {
        console.log('❌ Pollinations failed:', e.message);
    }
}

test();
