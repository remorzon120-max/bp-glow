import { q } from '@/lib/db';
import { handle, requireUser, isPremium } from '@/lib/auth';
import { getStripe } from '@/lib/stripe';

const publicUser = (u) => ({
  id: u.id, email: u.email, name: u.name, provider: u.provider,
  premium: isPremium(u), lifetime: u.lifetime_premium, lifetimeSince: u.lifetime_granted_at,
  subStatus: u.sub_status, subPeriodEnd: u.sub_period_end, hasBilling: !!u.stripe_customer_id,
  profile: u.profile, memoryEnabled: u.memory_enabled,
});

export const GET = handle(async () => Response.json(publicUser(await requireUser())));

const ALLOWED = ['ageRange', 'gender', 'hairType', 'hairLength', 'hairGoals', 'skinType', 'skinConcerns', 'skinBudget',
  'diet', 'restrictions', 'allergies', 'fitnessGoal', 'fitnessLevel', 'workoutPlace', 'daysPerWeek', 'notes', 'onboarded'];

export const PUT = handle(async (req) => {
  const u = await requireUser();
  const b = await req.json();
  const profile = { ...u.profile };
  for (const k of ALLOWED) if (k in (b.profile || {})) profile[k] = typeof b.profile[k] === 'string' ? b.profile[k].slice(0, 400) : b.profile[k];
  const [row] = await q(
    'UPDATE users SET profile=$2, name=COALESCE($3,name), memory_enabled=COALESCE($4,memory_enabled) WHERE id=$1 RETURNING *',
    [u.id, JSON.stringify(profile), b.name ?? null, typeof b.memoryEnabled === 'boolean' ? b.memoryEnabled : null]
  );
  return Response.json(publicUser(row));
});

// Permanently delete account + all personal data (photos are never stored).
export const DELETE = handle(async () => {
  const u = await requireUser();
  if (u.stripe_subscription_id && ['active', 'trialing', 'past_due'].includes(u.sub_status)) {
    await getStripe()?.subscriptions.cancel(u.stripe_subscription_id).catch((e) => console.error(e));
  }
  await q('DELETE FROM users WHERE id=$1', [u.id]);
  return Response.json({ ok: true });
});
