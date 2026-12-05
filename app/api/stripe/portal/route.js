import { handle, requireUser, HttpError } from '@/lib/auth';
import { requireStripe } from '@/lib/stripe';

export const POST = handle(async (req) => {
  const u = await requireUser();
  if (!u.stripe_customer_id) throw new HttpError(400, 'No billing account yet.');
  const session = await requireStripe().billingPortal.sessions.create({
    customer: u.stripe_customer_id,
    return_url: `${process.env.NEXTAUTH_URL || new URL(req.url).origin}/profile`,
  });
  return Response.json({ url: session.url });
});
