// Run: npm run test:promo  (uses a throwaway embedded Postgres)
import assert from 'node:assert/strict';
import fs from 'node:fs';
process.env.PGLITE_DIR = './.data/test-' + Date.now();
delete process.env.DATABASE_URL;
const { q } = await import('../lib/db.js');
const { redeemPromo, promoStatus, adminUpdatePromo } = await import('../lib/promo.js');

for (let i = 0; i < 13; i++) await q('INSERT INTO users (id,email) VALUES ($1,$2)', ['u' + i, `u${i}@t.dev`]);

assert.equal((await promoStatus('zaveon464')).remaining, 10);

// 12 different users hammer the code at once, with mixed casing.
const codes = ['ZAVEON464', 'zaveon464', ' Zaveon464 '];
const res = await Promise.all([...Array(12)].map((_, i) => redeemPromo('u' + i, codes[i % 3])));
const wins = res.filter((r) => r.ok);
assert.equal(wins.length, 10, 'exactly 10 redemptions');
assert.equal(res.filter((r) => r.status === 410).length, 2);
assert.equal(res.find((r) => r.status === 410).error, 'This exclusive lifetime offer has ended.');

// Same user repeated / parallel requests never double-redeem.
const again = await Promise.all([redeemPromo('u0', 'zaveon464'), redeemPromo('u0', 'ZAVEON464')]);
assert.ok(again.every((r) => !r.ok));

const st = await promoStatus('ZAVEON464');
assert.deepEqual([st.remaining, st.active], [0, false]);
const [{ n }] = await q('SELECT count(*)::int n FROM users WHERE lifetime_premium');
assert.equal(n, 10);
assert.equal((await redeemPromo('u12', 'nope')).status, 404);

// Only admin path can reopen; raising the limit to 11 lets one more in.
await adminUpdatePromo('ZAVEON464', { maxRedemptions: 11 });
assert.equal((await redeemPromo('u12', 'zaveon464')).ok, true);
assert.equal((await promoStatus('ZAVEON464')).active, false);
await assert.rejects(adminUpdatePromo('ZAVEON464', { maxRedemptions: 5 }));

fs.rmSync(process.env.PGLITE_DIR, { recursive: true, force: true });
console.log('✅ promo tests passed: 10/10 cap, case-insensitive, no double redemption, auto-deactivate, admin-only changes');
