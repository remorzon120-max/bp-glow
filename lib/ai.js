// AI integration layer (Anthropic Messages API, vision-capable).
// No canned responses: if the key is missing, callers get a clear 503.
import { HttpError } from './auth.js';

export const SAFETY = `You are BP Glow, a supportive, practical, non-judgmental glow-up coach (skincare, hair, grooming, fitness, nutrition).
Rules:
- Never diagnose skin diseases or medical conditions from photos or text. Describe only visible, cosmetic observations in plain language, and recommend a dermatologist or doctor for anything persistent, painful, spreading, bleeding, or worrying.
- Face-shape results are estimates, never definitive measurements.
- Never encourage extreme weight loss, restrictive eating, very low calories, skipping meals, excessive exercise, or unrealistic body changes. Favor balanced, sustainable habits.
- Never comment on attractiveness, rate looks, or make judgments about race, ethnicity, or body worth.
- If the user's age range is under 18, keep fitness and nutrition age-appropriate and suggest involving a parent or doctor for big changes.
- Prices are estimates unless live data is provided; never claim a price is a live store price.
- If an image is not a usable face/food/fridge photo, say so in the JSON "error" field.`;

export function imageBlock(dataUrl) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(dataUrl || '');
  if (!m) throw new HttpError(400, 'Please upload a JPEG, PNG or WebP photo.');
  if (m[2].length > 7_000_000) throw new HttpError(413, 'Photo is too large.');
  return { type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } };
}

// Free option: GitHub Models (OpenAI-compatible), used when ANTHROPIC_API_KEY is absent.
async function callGitHub({ system, messages, maxTokens }) {
  const conv = (c) => typeof c === 'string' ? c : c.map((b) => b.type === 'image'
    ? { type: 'image_url', image_url: { url: `data:${b.source.media_type};base64,${b.source.data}` } }
    : { type: 'text', text: b.text });
  const res = await fetch('https://models.github.ai/inference/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.GITHUB_MODEL || 'openai/gpt-4.1-mini',
      max_tokens: Math.min(maxTokens, 4000),
      messages: [{ role: 'system', content: system }, ...messages.map((m) => ({ role: m.role, content: conv(m.content) }))],
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('GitHub Models error', res.status, data?.error);
    throw new HttpError(502, res.status === 429 ? 'Free AI limit reached for now. Try again later.' : 'The AI service is unavailable right now. Please try again.');
  }
  return (data.choices?.[0]?.message?.content || '').trim();
}

export async function callClaude({ system, messages, maxTokens = 3000 }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key && process.env.GITHUB_TOKEN) return callGitHub({ system: `${SAFETY}\n\n${system}`, messages, maxTokens });
  if (!key) throw new HttpError(503, 'AI is not configured yet. Add ANTHROPIC_API_KEY to the server environment.');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
      max_tokens: maxTokens,
      system: `${SAFETY}\n\n${system}`,
      messages,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error('Anthropic error', res.status, data?.error);
    throw new HttpError(502, 'The AI service is unavailable right now. Please try again.');
  }
  return (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
}

export async function aiJSON({ system, content, maxTokens }) {
  const text = await callClaude({
    system: `${system}\nRespond with ONLY one valid JSON object, no markdown fences or commentary.`,
    messages: [{ role: 'user', content }],
    maxTokens,
  });
  const s = text.indexOf('{'), e = text.lastIndexOf('}');
  try {
    return JSON.parse(text.slice(s, e + 1));
  } catch {
    throw new HttpError(502, 'The AI returned an unreadable answer. Please try again.');
  }
}
