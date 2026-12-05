import { q } from '@/lib/db';
import { handle, requireUser, HttpError } from '@/lib/auth';
import { requireStripe } from '@/lib/stripe';

// Starts a $1.99/mo Stripe Checkout subscription (7-day trial for first-timers).
// Card details are handled entirely by Stripe and never touch our servers.
export const POST = handle(async (req) => {
  const u = await requireUser();
  if (u.lifetime_premium) throw new HttpError(400, 'You have Lifetime Premium. You will never be charged.');
  if (['active', 'trialing'].includes(u.sub_status)) throw new HttpError(400, 'You are already subscribed.');
  const stripe = requireStripe();
  let customer = u.stripe_customer_id;
  if (!customer) {
    customer = (await stripe.customers.create({ email: u.email, metadata: { userId: u.id } })).id;
    await q('UPDATE users SET stripe_customer_id=$2 WHERE id=$1', [u.id, customer]);
  }
  const origin = process.env.NEXTAUTH_URL || new URL(req.url).origin;
  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer,
    client_reference_id: u.id,
    line_items: [{ price: process.env.STRIPE_PRICE_ID, quantity: 1 }],
    subscription_data: { metadata: { userId: u.id }, ...(u.sub_status ? {} : { trial_period_days: 7 }) },
    allow_promotion_codes: false,
    success_url: `${origin}/profile?billing=success`,
    cancel_url: `${origin}/profile?billing=cancel`,
  });
  return Response.json({ url: session.url });
});
