import { q } from '@/lib/db';
import { getStripe } from '@/lib/stripe';

// Stripe -> subscription status sync. Configure endpoint: /api/stripe/webhook
// Events: customer.subscription.created/updated/deleted
export async function POST(req) {
  const stripe = getStripe();
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return new Response('Not configured', { status: 503 });
  let ev;
  try {
    ev = stripe.webhooks.constructEvent(await req.text(), req.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return new Response('Bad signature', { status: 400 });
  }
  if (ev.type.startsWith('customer.subscription.')) {
    const sub = ev.data.object;
    const end = sub.current_period_end ?? sub.items?.data?.[0]?.current_period_end;
    await q(
      'UPDATE users SET sub_status=$2, stripe_subscription_id=$3, sub_period_end=to_timestamp($4) WHERE stripe_customer_id=$1',
      [sub.customer, ev.type.endsWith('deleted') ? 'canceled' : sub.status, sub.id, end || null]
    );
  }
  return Response.json({ received: true });
}
