// Lifetime promo code logic. Everything here runs server-side inside one
// database transaction. The promo row is locked (SELECT ... FOR UPDATE), so
// concurrent requests are serialized and the counter can never pass the limit.
// UNIQUE(code, user_id) blocks repeat redemptions from any device/request.
import { q, tx } from './db.js';

export const normalizeCode = (c) => String(c || '').trim().toUpperCase();

export async function promoStatus(rawCode) {
  const [p] = await q('SELECT code, max_redemptions, redeemed_count, active FROM promo_codes WHERE code=$1', [normalizeCode(rawCode)]);
  if (!p) return null;
  const remaining = Math.max(0, p.max_redemptions - p.redeemed_count);
  return { code: p.code, max: p.max_redemptions, remaining, active: p.active && remaining > 0 };
}

export async function redeemPromo(userId, rawCode) {
  const code = normalizeCode(rawCode);
  if (!code) return { ok: false, status: 400, error: 'Enter a promo code.' };
  try {
    return await tx(async (t) => {
      const [p] = await t.q('SELECT * FROM promo_codes WHERE code=$1 FOR UPDATE', [code]);
      if (!p) return { ok: false, status: 404, error: 'That promo code is not valid.' };
      const left = () => Math.max(0, p.max_redemptions - p.redeemed_count);

      const [u] = await t.q('SELECT id, lifetime_premium FROM users WHERE id=$1 FOR UPDATE', [userId]);
      if (!u) return { ok: false, status: 404, error: 'Account not found.' };

      const prior = await t.q('SELECT 1 FROM promo_redemptions WHERE code=$1 AND user_id=$2', [code, userId]);
      if (prior.length || u.lifetime_premium)
        return { ok: false, status: 409, error: 'This account already has Lifetime Premium.', remaining: left(), max: p.max_redemptions };

      if (!p.active || p.redeemed_count >= p.max_redemptions)
        return { ok: false, status: 410, error: 'This exclusive lifetime offer has ended.', remaining: 0, max: p.max_redemptions };

      const [upd] = await t.q(
        `UPDATE promo_codes
            SET redeemed_count = redeemed_count + 1,
                active = (redeemed_count + 1 < max_redemptions),
                updated_at = now()
          WHERE code=$1 AND active AND redeemed_count < max_redemptions
          RETURNING redeemed_count, max_redemptions`,
        [code]
      );
      if (!upd) return { ok: false, status: 410, error: 'This exclusive lifetime offer has ended.', remaining: 0, max: p.max_redemptions };

      await t.q('INSERT INTO promo_redemptions (code, user_id) VALUES ($1, $2)', [code, userId]);
      await t.q('UPDATE users SET lifetime_premium=TRUE, lifetime_granted_at=now() WHERE id=$1', [userId]);
      return { ok: true, status: 200, remaining: upd.max_redemptions - upd.redeemed_count, max: upd.max_redemptions };
    });
  } catch (e) {
    // Unique violation = a parallel request for the same account won the race.
    if (e?.code === '23505') return { ok: false, status: 409, error: 'This account already has Lifetime Premium.' };
    throw e;
  }
}

// Admin-only (enforced in the route). Change limit, reset counter, or toggle.
export async function adminUpdatePromo(rawCode, { maxRedemptions, resetCount, active }) {
  const code = normalizeCode(rawCode);
  return tx(async (t) => {
    const [p] = await t.q('SELECT * FROM promo_codes WHERE code=$1 FOR UPDATE', [code]);
    if (!p) {
      if (!(maxRedemptions >= 0)) throw new Error('Unknown code; provide maxRedemptions to create it.');
      await t.q('INSERT INTO promo_codes (code, max_redemptions) VALUES ($1,$2)', [code, maxRedemptions]);
      return promoRow(t, code);
    }
    const count = resetCount ? 0 : p.redeemed_count;
    const max = Number.isInteger(maxRedemptions) ? maxRedemptions : p.max_redemptions;
    if (max < count) throw new Error(`Limit can't be below current redemptions (${count}).`);
    const act = (active ?? true) && count < max;
    await t.q('UPDATE promo_codes SET max_redemptions=$2, redeemed_count=$3, active=$4, updated_at=now() WHERE code=$1', [code, max, count, act]);
    return promoRow(t, code);
  });
}

async function promoRow(t, code) {
  const [p] = await t.q('SELECT * FROM promo_codes WHERE code=$1', [code]);
  const redemptions = await t.q('SELECT user_id, redeemed_at FROM promo_redemptions WHERE code=$1 ORDER BY redeemed_at', [code]);
  return { ...p, redemptions };
}

export { promoRow };
