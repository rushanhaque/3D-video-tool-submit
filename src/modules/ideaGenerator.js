import { chatCompletionJSON } from './llmClient.js';

/**
 * Generate a list of viral video ideas, then pick the best one.
 * FALLBACK: If LLM fails, returns a hardcoded "Zack D." style idea.
 */
export async function generateIdea() {
  console.log('🧠 Generating video ideas...');

  try {
    const result = await chatCompletionJSON({
      temperature: 0.8,
      maxTokens: 1024,
      messages: [
        {
          role: 'system',
          content: `You are a viral short-form video strategist for 3D animated educational content like Zack D. Films.
Topics: human body science, space, history, engineering, or "what happens if" scenarios.`,
        },
        {
          role: 'user',
          content: 'Generate 3 viral short video ideas. Select the BEST one. Respond in JSON: {"ideas": [...], "selected": {"title": "...", "hook": "...", "concept": "..."}}',
        },
      ],
    });
    console.log(`✅ Selected idea: "${result.selected.title}"`);
    return result.selected;
  } catch (error) {
    console.log(`   ⚠️  Idea generation failed: ${error.message}. Using fallback.`);
    return {
      title: "The Silent Killer: Could You Survive a Vacuum?",
      hook: "Imagine being sucked into space without a suit.",
      concept: "Shows the physical effects of a vacuum on the human body in 3D CGI detail, explaining why your lungs would explode and your blood would boil."
    };
  }
}
