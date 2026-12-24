import { env } from '../config/env.js';

const SYSTEM_PROMPT =
  'You are a cricket match chat moderator. Reply ONLY with "ALLOW" or "BLOCK". ' +
  'Allow normal cricket banter like "that bowling was terrible" or "what a bad shot". ' +
  'Block hate speech, slurs, threats, or explicit abuse.';

async function checkGemini(text) {
  if (!env.GEMINI_API_KEY) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(3000),
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${SYSTEM_PROMPT}\n\nMessage: ${text}` }] }],
    }),
  });

  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
  const data = await res.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim().toUpperCase() || '';
  if (reply.includes('BLOCK')) return false;
  if (reply.includes('ALLOW')) return true;
  return null;
}

async function checkGroq(text) {
  if (!env.GROQ_API_KEY) return null;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
    },
    signal: AbortSignal.timeout(3000),
    body: JSON.stringify({
      model: env.GROQ_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: text },
      ],
      max_tokens: 10,
      temperature: 0,
    }),
  });

  if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
  const data = await res.json();
  const reply = data?.choices?.[0]?.message?.content?.trim().toUpperCase() || '';
  if (reply.includes('BLOCK')) return false;
  if (reply.includes('ALLOW')) return true;
  return null;
}

export async function checkWithLlm(text) {
  try {
    const geminiResult = await checkGemini(text);
    if (geminiResult !== null) return geminiResult;
  } catch {
    // Fall through to Groq.
  }

  try {
    const groqResult = await checkGroq(text);
    if (groqResult !== null) return groqResult;
  } catch {
    // Both failed; rely on blocklist.
  }

  return true;
}
