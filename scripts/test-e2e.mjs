// End-to-end API test against a running server. Usage: BASE=http://localhost:3000 node scripts/test-e2e.mjs
import assert from 'node:assert/strict';
const BASE = process.env.BASE || 'http://localhost:3000';
const run = Date.now();

function client() {
  const jar = new Map();
  const f = async (path, opts = {}) => {
    const r = await fetch(BASE + path, { redirect: 'manual', ...opts, headers: { ...(opts.headers || {}), cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; ') } });
    for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    return r;
  };
  f.json = async (path, body, method = 'POST') => {
    const r = await f(path, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json().catch(() => null) };
  };
  f.login = async (email, password) => {
    const { csrfToken } = await (await f('/api/auth/csrf')).json();
    await f('/api/auth/callback/credentials', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ csrfToken, email, password, json: 'true' }) });
    return (await f.json('/api/auth/session', null, 'GET')).body;
  };
  return f;
}

const anon = client();
const ok = (m) => console.log('  ✓', m);

assert.equal((await anon('/login')).status, 200); ok('login page renders');
assert.equal((await anon('/')).status, 307); ok('protected pages redirect to login');
assert.equal((await anon.json('/api/plan', null, 'GET')).status, 401); ok('APIs require auth');

const st0 = (await anon.json('/api/promo?code=ZAVEON464', null, 'GET')).body;
assert.deepEqual([st0.remaining, st0.max], [10, 10]); ok('Lifetime Passes Remaining: 10/10');

// 12 sign-ups race for the code with mixed casing.
const regs = await Promise.all([...Array(12)].map((_, i) => anon.json('/api/register', { name: 'U' + i, email: `u${i}-${run}@t.dev`, password: 'password123', terms: true, promo: i % 2 ? 'zaveon464' : 'ZAVEON464' })));
assert.ok(regs.every((r) => r.status === 200));
const won = regs.filter((r) => r.body.promo?.ok).length;
assert.equal(won, 10); ok('exactly 10 of 12 concurrent sign-ups got lifetime');
assert.equal(regs.filter((r) => r.body.promo?.error === 'This exclusive lifetime offer has ended.').length, 2); ok('11th+ see "offer has ended"');
const st1 = (await anon.json('/api/promo', null, 'GET')).body;
assert.deepEqual([st1.remaining, st1.active], [0, false]); ok('counter 0/10 and code auto-deactivated');

const winner = regs.findIndex((r) => r.body.promo?.ok);
const loser = regs.findIndex((r) => !r.body.promo?.ok);
const a = client();
assert.ok((await a.login(`u${winner}-${run}@t.dev`, 'password123'))?.user?.id); ok('credentials login works');
const me = (await a.json('/api/me', null, 'GET')).body;
assert.ok(me.premium && me.lifetime); ok('winner has lifetime premium');
const again = await Promise.all([a.json('/api/promo', { code: 'ZAVEON464' }), a.json('/api/promo', { code: 'zaveon464' })]);
assert.ok(again.every((r) => r.status !== 200)); ok('repeat redemption rejected');
assert.equal((await a.json('/api/stripe/checkout', {})).status, 400); ok('lifetime user can never be sent to checkout');

const ai = await a.json('/api/ai/fitness', { goal: 'General fitness' });
assert.ok([200, 503, 502].includes(ai.status)); ok(`AI route reachable for premium (${ai.status}${ai.status === 503 ? ': key not set, honest error' : ''})`);
assert.equal((await a.json('/api/ai/face', { image: 'data:image/jpeg;base64,AAAA' })).status, 400); ok('photo analysis requires consent');

const b = client();
await b.login(`u${loser}-${run}@t.dev`, 'password123');
assert.equal((await b.json('/api/ai/skin', { notes: 'oily' })).status, 402); ok('free user gets paywall (402)');
assert.equal((await b.json('/api/chat', { message: 'hi' })).status, 402); ok('chat is premium');
assert.equal((await b.json('/api/admin/promo', null, 'GET')).status, 403); ok('non-admin cannot touch promo');

assert.equal((await b.json('/api/me', { profile: { fitnessGoal: 'Build muscle', onboarded: true, evil: 1 } }, 'PUT')).body.profile.evil, undefined); ok('profile update whitelisted');
await b.json('/api/workouts', { exercise: 'Squat', weight: 95, reps: 8, sets: 3 });
await b.json('/api/workouts', { exercise: 'Squat', weight: 100, reps: 8, sets: 3 });
assert.equal((await b.json('/api/workouts', null, 'GET')).body.length, 2); ok('workout + strength logging');
await b.json('/api/plan', { taskId: 'd1', done: true });
const dash = (await b.json('/api/plan', null, 'GET')).body;
assert.ok(dash.doneToday.includes('d1') && dash.week.length === 7); ok('task completion + 7-day activity');

assert.equal((await anon.json('/api/password-reset', { email: `u0-${run}@t.dev` })).status, 200); ok('password reset request');
assert.equal((await anon.json('/api/password-reset', { token: 'bad', password: 'newpassword1' })).status, 400); ok('bad reset token rejected');
assert.equal((await anon.json('/api/register', { email: `u0-${run}@t.dev`, password: 'password123', terms: true })).status, 409); ok('duplicate email rejected');

assert.equal((await b.json('/api/me', null, 'DELETE')).status, 200);
assert.equal((await b.json('/api/me', null, 'GET')).status, 401); ok('account deletion');
assert.equal((await anon.json('/api/promo', null, 'GET')).body.remaining, 0); ok('deleting accounts never frees passes');

console.log('\n✅ all end-to-end checks passed');
