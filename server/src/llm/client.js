import { env } from '../config/env.js';

async function callGemini({ systemPrompt, userPrompt, maxTokens, timeoutMs }) {
  if (!env.GEMINI_API_KEY) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
      generationConfig: { maxOutputTokens: maxTokens, temperature: 0.4 },
    }),
  });

  if (!res.ok) {
    const err = new Error(`Gemini HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

async function callGroq({ systemPrompt, userPrompt, maxTokens, timeoutMs }) {
  if (!env.GROQ_API_KEY) return null;

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
    },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      model: env.GROQ_MODEL,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      max_tokens: maxTokens,
      temperature: 0.4,
    }),
  });

  if (!res.ok) {
    const err = new Error(`Groq HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  return data?.choices?.[0]?.message?.content?.trim() || null;
}

export async function generateText({
  systemPrompt,
  userPrompt,
  maxTokens = 120,
  timeoutMs = 3000,
}) {
  let lastError = null;

  try {
    const geminiText = await callGemini({ systemPrompt, userPrompt, maxTokens, timeoutMs });
    if (geminiText !== null) return geminiText;
  } catch (err) {
    console.error(`[LLM:gemini model=${env.GEMINI_MODEL}] failed:`, err.message);
    lastError = err;
  }

  try {
    const groqText = await callGroq({ systemPrompt, userPrompt, maxTokens, timeoutMs });
    if (groqText !== null) return groqText;
  } catch (err) {
    console.error(`[LLM:groq model=${env.GROQ_MODEL}] failed:`, err.message);
    lastError = err;
  }

  if (lastError) {
    throw lastError;
  }
  return null;
}
