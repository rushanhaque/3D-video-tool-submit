import { chatCompletionJSON } from './llmClient.js';
import { config } from '../config.js';

/**
 * Takes a video idea and generates a scene-by-scene script.
 * FALLBACK: If LLM fails, returns a hardcoded script for the fallback idea.
 */
export async function writeScript(idea) {
  console.log('📝 Writing script...');

  try {
    const script = await chatCompletionJSON({
      temperature: 0.7,
      maxTokens: 2048,
      messages: [
        {
          role: 'system',
          content: 'You are an expert scriptwriter for 3D animatied short-form videos like Zack D. Films.',
        },
        {
          role: 'user',
          content: `Write a 5-scene script for: ${idea.title}. Content: ${idea.concept}. Respond in JSON: {"title": "...", "scenes": [{"sceneNumber": 1, "narration": "...", "visualDescription": "...", "duration": 4}]}`,
        },
      ],
    });
    console.log(`✅ Script written: ${script.scenes.length} scenes`);
    return script;
  } catch (error) {
    console.log(`   ⚠️  Script writing failed: ${error.message}. Using fallback.`);
    return {
      title: idea.title,
      scenes: [
        { sceneNumber: 1, narration: idea.hook, visualDescription: "3D render of a person being pulled into a dark spatial void.", duration: 4 },
        { sceneNumber: 2, narration: "In a vacuum, there's no air pressure to hold you together.", visualDescription: "Detailed close-up of skin and veins under extreme pressure change.", duration: 4 },
        { sceneNumber: 3, narration: "Your lungs would expand until they literally pop.", visualDescription: "X-ray style 3D animation of lungs expanding rapidly.", duration: 4 },
        { sceneNumber: 4, narration: "Wait—it gets worse. Your blood starts to boil from the heat of your own body.", visualDescription: "Microscopic view of blood cells bubbling and rushing through veins.", duration: 4 },
        { sceneNumber: 5, narration: "You have 15 seconds before you pass out forever. Stay safe on Earth.", visualDescription: "The camera zooms out to show the Earth as a peaceful blue marble.", duration: 4 },
      ]
    };
  }
}
