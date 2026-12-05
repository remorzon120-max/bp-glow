'use client';
import { useEffect, useState } from 'react';
import { signIn, getProviders } from 'next-auth/react';
import Link from 'next/link';
import { api, PromoWin, Seg } from '@/components/ui';
import OAuth from '@/components/OAuth';

export default function Register() {
  const [f, setF] = useState({ name: '', email: '', password: '', ageRange: '', promo: '', terms: false });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [won, setWon] = useState(false);
  const [promoMsg, setPromoMsg] = useState('');
  const [st, setSt] = useState(null);
  const [prov, setProv] = useState({});
  useEffect(() => {
    getProviders().then((p) => setProv(p || {}));
    api('/api/promo?code=ZAVEON464', { method: 'GET' }).then(setSt).catch(() => {});
  }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? (e.target.type === 'checkbox' ? e.target.checked : e.target.value) : e });

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const r = await api('/api/register', { body: f });
      await signIn('credentials', { email: f.email, password: f.password, redirect: false });
      if (r.promo?.ok) { setWon(true); setTimeout(() => (location.href = '/onboarding'), 3500); return; }
      if (r.promo && !r.promo.ok) { setPromoMsg(r.promo.error); setTimeout(() => (location.href = '/onboarding'), 3000); return; }
      location.href = '/onboarding';
    } catch (e) { setErr(e.message); setBusy(false); }
  };

  if (won) return <div className="auth"><PromoWin /><p className="muted small" style={{ textAlign: 'center' }}>Setting up your account…</p></div>;
  if (promoMsg) return <div className="auth"><div className="note">Account created! Promo code: {promoMsg}</div><p className="muted small">Taking you to setup…</p></div>;

  return (
    <div className="auth">
      <div className="logo"><i />BP Glow</div>
      <div><h1>Start your glow-up</h1><p className="muted">Skincare, hair, fitness & food — personalized by AI.</p></div>
      <form className="stack" onSubmit={submit}>
        <input className="input" placeholder="First name" value={f.name} onChange={set('name')} />
        <input className="input" type="email" placeholder="Email" autoComplete="email" required value={f.email} onChange={set('email')} />
        <input className="input" type="password" placeholder="Password (8+ characters)" autoComplete="new-password" required minLength={8} value={f.password} onChange={set('password')} />
        <div className="field">Age range<Seg options={['13-17', '18-24', '25-34', '35-44', '45+']} value={f.ageRange} onChange={set('ageRange')} /></div>
        <div className="field">Have a promo code?
          <input className="input" placeholder="Enter your code" value={f.promo} onChange={set('promo')} autoCapitalize="characters" />
          {st && <span className="tiny">{st.remaining > 0 ? <>Lifetime Passes Remaining: <b className="counter">{st.remaining}/{st.max}</b></> : 'This exclusive lifetime offer has ended.'}</span>}
        </div>
        <label className="row small muted"><input type="checkbox" checked={f.terms} onChange={set('terms')} /> I agree to the Terms and Privacy Policy.</label>
        {err && <div className="note err">{err}</div>}
        <button className="btn accent block" disabled={busy}>{busy ? 'Creating account…' : f.promo ? 'Create account & redeem code' : 'Create account'}</button>
      </form>
      <OAuth prov={prov} />
      <p className="small muted" style={{ textAlign: 'center' }}>Already have an account? <Link href="/login"><b>Log in</b></Link></p>
    </div>
  );
}
