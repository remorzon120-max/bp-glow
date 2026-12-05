'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/components/ui';

export default function Reset() {
  const [token, setToken] = useState(null);
  const [v, setV] = useState('');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setToken(new URLSearchParams(location.search).get('token')), []);
  const submit = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api('/api/password-reset', { body: token ? { token, password: v } : { email: v } });
      setMsg({ ok: true, t: token ? 'Password updated. You can log in now.' : r.message });
    } catch (e) { setMsg({ ok: false, t: e.message }); }
    setBusy(false);
  };
  return (
    <div className="auth">
      <div className="logo"><i />BP Glow</div>
      <h1>{token ? 'Choose a new password' : 'Reset password'}</h1>
      <form className="stack" onSubmit={submit}>
        <input className="input" type={token ? 'password' : 'email'} minLength={token ? 8 : undefined} required placeholder={token ? 'New password (8+ characters)' : 'Your email'} value={v} onChange={(e) => setV(e.target.value)} />
        {msg && <div className={`note ${msg.ok ? 'ok' : 'err'}`}>{msg.t}</div>}
        <button className="btn accent block" disabled={busy}>{token ? 'Update password' : 'Send reset link'}</button>
      </form>
      <Link href="/login" className="small muted" style={{ textAlign: 'center' }}>Back to login</Link>
    </div>
  );
}
