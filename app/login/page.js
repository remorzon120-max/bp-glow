'use client';
import { useEffect, useState } from 'react';
import { signIn, getProviders } from 'next-auth/react';
import OAuth from '@/components/OAuth';
import Link from 'next/link';

export default function Login() {
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [prov, setProv] = useState({});
  useEffect(() => { getProviders().then((p) => setProv(p || {})); }, []);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await signIn('credentials', { ...f, redirect: false });
    setBusy(false);
    if (r?.ok) window.location.href = new URLSearchParams(location.search).get('callbackUrl') || '/';
    else setErr('Wrong email or password.');
  };
  return (
    <div className="auth">
      <div className="logo"><i />BP Glow</div>
      <div><h1>Welcome back</h1><p className="muted">Your glow-up plan is waiting.</p></div>
      <form className="stack" onSubmit={submit}>
        <input className="input" type="email" placeholder="Email" autoComplete="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input className="input" type="password" placeholder="Password" autoComplete="current-password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {err && <div className="note err">{err}</div>}
        <button className="btn accent block" disabled={busy}>{busy ? 'Signing in…' : 'Log in'}</button>
        <Link href="/reset" className="small muted" style={{ textAlign: 'center' }}>Forgot password?</Link>
      </form>
      <OAuth prov={prov} />
      <p className="small muted" style={{ textAlign: 'center' }}>New here? <Link href="/register"><b>Create an account</b></Link></p>
    </div>
  );
}
