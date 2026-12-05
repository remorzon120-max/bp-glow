import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import Apple from 'next-auth/providers/apple';
import { getServerSession } from 'next-auth';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { q } from './db.js';

const env = process.env;

export const authOptions = {
  secret: env.NEXTAUTH_SECRET,
  session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 30 },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      name: 'Email',
      credentials: { email: {}, password: {} },
      async authorize(c) {
        const email = String(c?.email || '').trim().toLowerCase();
        const [u] = await q('SELECT id, email, name, password_hash FROM users WHERE email=$1', [email]);
        if (!u?.password_hash || !(await bcrypt.compare(String(c.password || ''), u.password_hash))) return null;
        return { id: u.id, email: u.email, name: u.name };
      },
    }),
    ...(env.GOOGLE_CLIENT_ID ? [Google({ clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET })] : []),
    ...(env.APPLE_ID ? [Apple({ clientId: env.APPLE_ID, clientSecret: env.APPLE_SECRET })] : []),
  ],
  callbacks: {
    async jwt({ token, account }) {
      if (account && account.provider !== 'credentials') {
        const email = String(token.email || '').toLowerCase();
        const [u] = await q(
          `INSERT INTO users (id, email, name, provider) VALUES ($1,$2,$3,$4)
           ON CONFLICT (email) DO UPDATE SET name = COALESCE(users.name, EXCLUDED.name)
           RETURNING id`,
          [crypto.randomUUID(), email, token.name || null, account.provider]
        );
        token.uid = u.id;
      } else if (account) token.uid = token.sub;
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.uid;
      return session;
    },
  },
};

export class HttpError extends Error {
  constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; }
}

export async function requireUser() {
  const s = await getServerSession(authOptions);
  if (!s?.user?.id) throw new HttpError(401, 'Please sign in.');
  const [u] = await q('SELECT * FROM users WHERE id=$1', [s.user.id]);
  if (!u) throw new HttpError(401, 'Account not found.');
  return u;
}

// Lifetime promo premium is independent of Stripe: it never expires and
// survives any change to the monthly plan.
export const isPremium = (u) =>
  !!u.lifetime_premium || ['active', 'trialing'].includes(u.sub_status);

export async function requirePremium() {
  const u = await requireUser();
  if (!isPremium(u)) throw new HttpError(402, 'BP Glow Premium is required for AI features.');
  return u;
}

// Wrap route handlers: consistent JSON errors.
export const handle = (fn) => async (req, ctx) => {
  try {
    return await fn(req, ctx);
  } catch (e) {
    const status = e.status || 500;
    if (status >= 500) console.error(e);
    return Response.json({ error: status >= 500 && !e.expose ? 'Something went wrong. Please try again.' : e.message, ...(e.extra || {}) }, { status });
  }
};

export const hashPassword = (p) => bcrypt.hash(p, 11);
