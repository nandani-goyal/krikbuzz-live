import { matchesBlocklist } from './blocklist.js';
import { checkWithLlm } from './llmModeration.js';

export async function moderateChat(text, llmCheck = checkWithLlm) {
  if (matchesBlocklist(text)) {
    return { allowed: false, reason: 'Message blocked by moderation' };
  }

  const llmAllowed = await llmCheck(text);
  if (!llmAllowed) {
    return { allowed: false, reason: 'Message blocked by moderation' };
  }

  return { allowed: true };
}
