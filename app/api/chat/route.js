import { q } from '@/lib/db';
import { handle, requireUser, requirePremium, HttpError } from '@/lib/auth';
import { callClaude } from '@/lib/ai';

export const maxDuration = 300;

export const GET = handle(async () => {
  const u = await requireUser();
  return Response.json(await q('SELECT role, content FROM chat_messages WHERE user_id=$1 ORDER BY id DESC LIMIT 40', [u.id]).then((r) => r.reverse()));
});

export const POST = handle(async (req) => {
  const u = await requirePremium();
  const text = String((await req.json()).message || '').trim().slice(0, 2000);
  if (!text) throw new HttpError(400, 'Type a message.');
  const history = (await q('SELECT role, content FROM chat_messages WHERE user_id=$1 ORDER BY id DESC LIMIT 16', [u.id])).reverse();
  let context = 'The user turned memory off: do not use stored preferences or past recommendations.';
  if (u.memory_enabled) {
    const recent = await q('SELECT kind, summary, created_at FROM analyses WHERE user_id=$1 ORDER BY created_at DESC LIMIT 6', [u.id]);
    const [plan] = await q('SELECT plan FROM plans WHERE user_id=$1', [u.id]);
    context = `User-approved profile: ${JSON.stringify(u.profile)}\nRecent recommendations: ${JSON.stringify(recent)}\nCurrent glow-up plan headline: ${plan?.plan?.headline || 'none yet'}`;
  }
  const reply = await callClaude({
    system: `You are the BP Glow chat coach. Be warm, practical, and concise (short paragraphs or bullets, under ~180 words unless asked). Use the context when it helps.\n${context}`,
    messages: [...history, { role: 'user', content: text }],
    maxTokens: 900,
  });
  await q('INSERT INTO chat_messages (user_id, role, content) VALUES ($1,$2,$3),($1,$4,$5)', [u.id, 'user', text, 'assistant', reply]);
  return Response.json({ reply });
});

export const DELETE = handle(async () => {
  const u = await requireUser();
  await q('DELETE FROM chat_messages WHERE user_id=$1', [u.id]);
  return Response.json({ ok: true });
});
