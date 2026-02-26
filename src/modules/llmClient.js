import axios from 'axios';
import { config } from '../config.js';

/**
 * LLM client using Pollinations.ai text API — 100% free, no API key needed.
 * Important: API allows only 1 queued request per IP, so we rate-limit aggressively.
 * Note: Seed MUST be a 32-bit integer (max ~4.2 billion).
 */

const API_URL = 'https://text.pollinations.ai/openai/chat/completions';

let requestCounter = 0;
const MIN_DELAY_MS = 15000; // 15s between calls (API allows only 1 in queue)
let lastRequestTime = 0;

async function rateLimitDelay() {
    const elapsed = Date.now() - lastRequestTime;
    if (lastRequestTime > 0 && elapsed < MIN_DELAY_MS) {
        const wait = MIN_DELAY_MS - elapsed;
        console.log(`   ⏳ Rate limit pause: ${(wait / 1000).toFixed(1)}s`);
        await new Promise((r) => setTimeout(r, wait));
    }
}

/**
 * Send a chat completion request via Pollinations.ai text API.
 */
/**
 * Send a chat completion request.
 * Tries local Ollama first (no keys, stable), falls back to Pollinations.ai.
 */
export async function chatCompletion({ model = 'qwen2.5-coder:7b', temperature = 0.7, maxTokens = 2048, messages }) {
    // 1. Try local Ollama
    try {
        console.log(`   🤖 Using Ollama (${config.ollama.model})...`);
        const response = await axios.post(`${config.ollama.baseUrl}/api/chat`, {
            model: config.ollama.model,
            messages: messages,
            stream: false,
            options: {
                temperature: temperature,
                num_predict: maxTokens
            }
        }, { timeout: 60000 });

        const content = response.data?.message?.content;
        if (content && content.trim().length > 0) {
            return content.trim();
        }
    } catch (error) {
        console.log(`   ⚠️  Ollama failed or not running: ${error.message}. Falling back to Pollinations.ai...`);
    }

    // 2. Fallback to Pollinations.ai (for Deployment)
    requestCounter++;
    const models = ['openai', 'mistral', 'llama']; // Try different models if one is busy
    let modelIndex = 0;

    let retries = 6; // More retries for deployment stability
    while (retries > 0) {
        await rateLimitDelay();
        lastRequestTime = Date.now();

        const currentModel = models[modelIndex % models.length];
        const pollBody = {
            model: currentModel,
            temperature,
            max_tokens: maxTokens,
            messages,
            seed: Math.floor(Math.random() * 1000000000),
        };

        try {
            console.log(`   🌐 Deploy Mode: Trying Pollinations.ai (${currentModel})...`);
            const response = await axios.post(API_URL, pollBody, {
                headers: { 'Content-Type': 'application/json' },
                timeout: 90000,
            });

            const content = response.data?.choices?.[0]?.message?.content;
            if (!content || content.trim().length === 0) {
                throw new Error('Empty response');
            }
            return content.trim();
        } catch (error) {
            retries--;
            modelIndex++; // Rotate model on failure
            const is429 = error.response?.status === 429;
            const delay = is429 ? 15000 : 5000;

            if (retries === 0) {
                throw new Error(`Cloud Deployment Error: Both Ollama and all free API fallbacks failed.`);
            }

            console.log(`   ⚠️  Fallback retry (${6 - retries}/6): ${currentModel} failed (${error.message}). Trying next...`);
            await new Promise((r) => setTimeout(r, delay));
        }
    }
}

/**
 * Send a chat completion and parse the JSON response.
 */
export async function chatCompletionJSON(options) {
    const text = await chatCompletion(options);

    // Try direct JSON parse first
    try {
        return JSON.parse(text);
    } catch { /* not pure JSON, try extracting */ }

    // Try extracting from markdown code block
    const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (codeBlockMatch) {
        try {
            return JSON.parse(codeBlockMatch[1].trim());
        } catch { /* continue */ }
    }

    // Try extracting first JSON object
    const objMatch = text.match(/\{[\s\S]*\}/);
    if (objMatch) {
        try {
            return JSON.parse(objMatch[0]);
        } catch { /* continue */ }
    }

    throw new Error(`Failed to parse JSON from LLM response:\n${text.substring(0, 300)}`);
}
