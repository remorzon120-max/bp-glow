import { handle, requireUser, HttpError } from '@/lib/auth';
import { promoStatus, redeemPromo } from '@/lib/promo';
import { getStripe } from '@/lib/stripe';

// GET ?code=ZAVEON464 -> { remaining, max, active }
export const GET = handle(async (req) => {
  const st = await promoStatus(new URL(req.url).searchParams.get('code') || 'ZAVEON464');
  if (!st) throw new HttpError(404, 'Unknown code.');
  return Response.json({ remaining: st.remaining, max: st.max, active: st.active });
});

export const POST = handle(async (req) => {
  const u = await requireUser();
  const r = await redeemPromo(u.id, (await req.json()).code);
  // Lifetime means never charged again: stop any running subscription.
  if (r.ok && u.stripe_subscription_id && ['active', 'trialing', 'past_due'].includes(u.sub_status)) {
    await getStripe()?.subscriptions.cancel(u.stripe_subscription_id).catch((e) => console.error(e));
  }
  return Response.json(r, { status: r.status });
});
