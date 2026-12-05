import { q } from '@/lib/db';
import { handle, requirePremium, HttpError } from '@/lib/auth';
import { aiJSON } from '@/lib/ai';
import { FEATURES } from '@/lib/features';

export const maxDuration = 300;

// POST /api/ai/{face|skin|fridge|grocery|fitness|plan}
// Photos are analyzed in memory and never stored; only the text result is saved.
export const POST = handle(async (req, { params }) => {
  const { feature } = await params;
  const f = FEATURES[feature];
  if (!f) throw new HttpError(404, 'Unknown feature.');
  const u = await requirePremium();
  const body = await req.json();
  if ((body.image || body.images?.length) && !body.consent)
    throw new HttpError(400, 'Please confirm you consent to AI analysis of your photo.');

  const recent = feature === 'plan'
    ? await q('SELECT kind, summary, result FROM analyses WHERE user_id=$1 ORDER BY created_at DESC LIMIT 4', [u.id])
    : null;
  const spec = f.build(body, u.profile, recent);
  const result = await aiJSON(spec);
  if (result.error) throw new HttpError(422, String(result.error));

  if (feature === 'plan') {
    result.daily = (result.daily || []).map((t, i) => ({ ...t, id: `d${i + 1}` }));
    result.weekly = (result.weekly || []).map((t, i) => ({ ...t, id: `w${i + 1}` }));
    await q(`INSERT INTO plans (user_id, plan) VALUES ($1,$2)
             ON CONFLICT (user_id) DO UPDATE SET plan=EXCLUDED.plan, created_at=now()`, [u.id, JSON.stringify(result)]);
  }
  const [row] = await q('INSERT INTO analyses (user_id, kind, summary, result) VALUES ($1,$2,$3,$4) RETURNING id, created_at',
    [u.id, feature, String(f.summary(result) || feature).slice(0, 140), JSON.stringify(result)]);
  return Response.json({ ...result, _id: row.id });
});
