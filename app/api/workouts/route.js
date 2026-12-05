import { q } from '@/lib/db';
import { handle, requireUser, HttpError } from '@/lib/auth';

export const GET = handle(async () => {
  const u = await requireUser();
  return Response.json(await q(`SELECT id, exercise, weight::float, reps, sets, minutes, to_char(day,'YYYY-MM-DD') AS day
                                FROM workout_logs WHERE user_id=$1 ORDER BY day DESC, id DESC LIMIT 200`, [u.id]));
});

export const POST = handle(async (req) => {
  const u = await requireUser();
  const b = await req.json();
  const exercise = String(b.exercise || '').trim().slice(0, 60);
  if (!exercise) throw new HttpError(400, 'Name the exercise.');
  const n = (v, max) => (v === '' || v == null || isNaN(v) ? null : Math.min(Math.max(Number(v), 0), max));
  const r = (v) => (v == null ? null : Math.round(v));
  await q('INSERT INTO workout_logs (user_id, exercise, weight, reps, sets, minutes) VALUES ($1,$2,$3,$4,$5,$6)',
    [u.id, exercise, n(b.weight, 2000), r(n(b.reps, 500)), r(n(b.sets, 50)), r(n(b.minutes, 600))]);
  return Response.json({ ok: true });
});

export const DELETE = handle(async (req) => {
  const u = await requireUser();
  await q('DELETE FROM workout_logs WHERE user_id=$1 AND id=$2', [u.id, new URL(req.url).searchParams.get('id')]);
  return Response.json({ ok: true });
});
