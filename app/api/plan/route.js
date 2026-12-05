import { q } from '@/lib/db';
import { handle, requireUser, isPremium, HttpError } from '@/lib/auth';

// Dashboard data: plan, today's completions, 7-day activity, recent analyses.
export const GET = handle(async () => {
  const u = await requireUser();
  const [[plan], today, week, recent] = await Promise.all([
    q('SELECT plan, created_at FROM plans WHERE user_id=$1', [u.id]),
    q('SELECT task_id FROM task_done WHERE user_id=$1 AND day=CURRENT_DATE', [u.id]),
    q(`SELECT to_char(d::date,'YYYY-MM-DD') AS day,
              (SELECT count(*)::int FROM task_done t WHERE t.user_id=$1 AND t.day=d::date) AS tasks,
              (SELECT count(*)::int FROM workout_logs w WHERE w.user_id=$1 AND w.day=d::date) AS workouts
         FROM generate_series(CURRENT_DATE - 6, CURRENT_DATE, interval '1 day') d ORDER BY d`, [u.id]),
    q('SELECT id, kind, summary, created_at FROM analyses WHERE user_id=$1 ORDER BY created_at DESC LIMIT 5', [u.id]),
  ]);
  const weeklyDone = await q(`SELECT DISTINCT task_id FROM task_done WHERE user_id=$1 AND day >= date_trunc('week', CURRENT_DATE)`, [u.id]);
  return Response.json({
    name: u.name, premium: isPremium(u), onboarded: !!u.profile?.onboarded,
    plan: plan?.plan || null, doneToday: today.map((r) => r.task_id), doneThisWeek: weeklyDone.map((r) => r.task_id),
    week, recent,
  });
});

// Toggle a task {taskId, done}
export const POST = handle(async (req) => {
  const u = await requireUser();
  const { taskId, done } = await req.json();
  if (!taskId) throw new HttpError(400, 'Missing task.');
  if (done) await q('INSERT INTO task_done (user_id, task_id, day) VALUES ($1,$2,CURRENT_DATE) ON CONFLICT DO NOTHING', [u.id, String(taskId).slice(0, 40)]);
  else await q(`DELETE FROM task_done WHERE user_id=$1 AND task_id=$2 AND day >= (CASE WHEN $2 LIKE 'w%' THEN date_trunc('week', CURRENT_DATE)::date ELSE CURRENT_DATE END)`, [u.id, String(taskId)]);
  return Response.json({ ok: true });
});
