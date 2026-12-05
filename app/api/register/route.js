import crypto from 'node:crypto';
import { q } from '@/lib/db';
import { handle, hashPassword, HttpError } from '@/lib/auth';
import { redeemPromo } from '@/lib/promo';

export const POST = handle(async (req) => {
  const b = await req.json();
  const email = String(b.email || '').trim().toLowerCase();
  const password = String(b.password || '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError(400, 'Enter a valid email.');
  if (password.length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
  if (!b.terms) throw new HttpError(400, 'Please accept the terms and privacy policy.');

  const id = crypto.randomUUID();
  const rows = await q(
    `INSERT INTO users (id, email, name, password_hash, profile) VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (email) DO NOTHING RETURNING id`,
    [id, email, String(b.name || '').slice(0, 80) || null, await hashPassword(password), JSON.stringify({ ageRange: b.ageRange || null })]
  );
  if (!rows.length) throw new HttpError(409, 'An account with this email already exists. Try logging in.');

  // Promo is redeemed server-side against the new account only.
  const promo = b.promo ? await redeemPromo(id, b.promo) : null;
  return Response.json({ ok: true, promo });
});
