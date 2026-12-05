import crypto from 'node:crypto';
import { q, tx } from '@/lib/db';
import { handle, hashPassword, HttpError } from '@/lib/auth';

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

// POST {email} -> emails a one-hour reset link (always same reply, no account probing)
// POST {token, password} -> sets the new password
export const POST = handle(async (req) => {
  const b = await req.json();
  if (b.token) {
    if (String(b.password || '').length < 8) throw new HttpError(400, 'Password must be at least 8 characters.');
    const hash = await hashPassword(b.password);
    const ok = await tx(async (t) => {
      const [r] = await t.q('UPDATE password_resets SET used=TRUE WHERE token_hash=$1 AND NOT used AND expires_at > now() RETURNING user_id', [sha(b.token)]);
      if (!r) return false;
      await t.q('UPDATE users SET password_hash=$2 WHERE id=$1', [r.user_id, hash]);
      return true;
    });
    if (!ok) throw new HttpError(400, 'This reset link is invalid or expired.');
    return Response.json({ ok: true });
  }

  const email = String(b.email || '').trim().toLowerCase();
  const [u] = await q('SELECT id FROM users WHERE email=$1', [email]);
  if (u) {
    const token = crypto.randomBytes(32).toString('hex');
    await q("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1,$2, now() + interval '1 hour')", [sha(token), u.id]);
    const link = `${process.env.NEXTAUTH_URL || new URL(req.url).origin}/reset?token=${token}`;
    if (process.env.RESEND_API_KEY) {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.EMAIL_FROM || 'BP Glow <no-reply@example.com>',
          to: email,
          subject: 'Reset your BP Glow password',
          html: `<p>Reset your password (link valid for 1 hour):</p><p><a href="${link}">${link}</a></p>`,
        }),
      });
    } else {
      console.warn('[password-reset] RESEND_API_KEY not set. Dev reset link:', link);
    }
  }
  return Response.json({ ok: true, message: 'If that email has an account, a reset link is on its way.' });
});
