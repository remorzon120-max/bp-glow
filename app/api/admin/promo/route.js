import { handle, requireUser, HttpError } from '@/lib/auth';
import { adminUpdatePromo, promoRow, normalizeCode } from '@/lib/promo';
import { tx } from '@/lib/db';

// Only emails listed in ADMIN_EMAILS may view/reset/modify promo limits.
async function requireAdmin() {
  const u = await requireUser();
  const admins = (process.env.ADMIN_EMAILS || '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  if (!admins.includes(u.email)) throw new HttpError(403, 'Admins only.');
  return u;
}

export const GET = handle(async (req) => {
  await requireAdmin();
  const code = normalizeCode(new URL(req.url).searchParams.get('code') || 'ZAVEON464');
  return Response.json(await tx((t) => promoRow(t, code)));
});

// POST { code, maxRedemptions?, resetCount?, active? }
export const POST = handle(async (req) => {
  await requireAdmin();
  const b = await req.json();
  try {
    return Response.json(await adminUpdatePromo(b.code || 'ZAVEON464', {
      maxRedemptions: b.maxRedemptions === undefined ? undefined : Number(b.maxRedemptions),
      resetCount: !!b.resetCount,
      active: typeof b.active === 'boolean' ? b.active : undefined,
    }));
  } catch (e) {
    throw new HttpError(400, e.message);
  }
});
