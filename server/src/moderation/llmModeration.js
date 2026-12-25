import { generateText } from '../llm/client.js';

const SYSTEM_PROMPT =
  'You are a cricket match chat moderator. Reply ONLY with "ALLOW" or "BLOCK". ' +
  'Allow normal cricket banter like "that bowling was terrible" or "what a bad shot". ' +
  'Block hate speech, slurs, threats, or explicit abuse.';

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
  } catch {
    return true;
  }
}
