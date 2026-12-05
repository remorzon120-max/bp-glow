import { q } from '@/lib/db';
import { handle, requireUser } from '@/lib/auth';

export const GET = handle(async (req) => {
  const u = await requireUser();
  const id = new URL(req.url).searchParams.get('id');
  return Response.json(id
    ? (await q('SELECT * FROM analyses WHERE user_id=$1 AND id=$2', [u.id, id]))[0] || null
    : await q('SELECT id, kind, summary, created_at FROM analyses WHERE user_id=$1 ORDER BY created_at DESC LIMIT 50', [u.id]));
});

// DELETE ?id=123 (one) or no id (all analyses + plan + chat)
export const DELETE = handle(async (req) => {
  const u = await requireUser();
  const id = new URL(req.url).searchParams.get('id');
  if (id) await q('DELETE FROM analyses WHERE user_id=$1 AND id=$2', [u.id, id]);
  else {
    await q('DELETE FROM analyses WHERE user_id=$1', [u.id]);
    await q('DELETE FROM plans WHERE user_id=$1', [u.id]);
    await q('DELETE FROM chat_messages WHERE user_id=$1', [u.id]);
  }
  return Response.json({ ok: true });
});
