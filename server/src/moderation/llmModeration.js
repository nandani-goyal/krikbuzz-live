import { generateText } from '../llm/client.js';

const SYSTEM_PROMPT =
  'You are a cricket match chat moderator. Reply ONLY with "ALLOW" or "BLOCK". ' +
  'Allow normal cricket criticism like "that bowling was terrible" or "what a bad shot". ' +
  'Block personal insults, hate speech, slurs, threats, or abuse in English, Hindi, or Hinglish.';

export async function checkWithLlm(text) {
  try {
    const reply = await generateText({
      systemPrompt: SYSTEM_PROMPT,
      userPrompt: `Message: ${text}`,
      maxTokens: 10,
      timeoutMs: 3000,
    });

    if (!reply) return true;
    const upper = reply.toUpperCase();
    if (upper.includes('BLOCK')) return false;
    if (upper.includes('ALLOW')) return true;
    return true;
  } catch (err) {
    console.error('[Moderation] LLM check failed:', err.message);
    return true;
  }
}
