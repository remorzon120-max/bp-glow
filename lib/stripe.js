import Stripe from 'stripe';
import { HttpError } from './auth.js';

let s;
export function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return (s ??= new Stripe(process.env.STRIPE_SECRET_KEY));
}
export function requireStripe() {
  const st = getStripe();
  if (!st || !process.env.STRIPE_PRICE_ID)
    throw new HttpError(503, 'Payments are not configured yet. Add STRIPE_SECRET_KEY and STRIPE_PRICE_ID.');
  return st;
}
