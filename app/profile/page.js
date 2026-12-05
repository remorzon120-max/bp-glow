'use client';
import { useEffect, useState } from 'react';
import { signOut } from 'next-auth/react';
import { api, useFetch, useAction, ErrorNote, Header, PromoBox, Paywall } from '@/components/ui';
import { STEPS, ProfileFields } from '@/components/ProfileFields';

export default function Profile() {
  const [me, reload, , setMe] = useFetch('/api/me');
  const [p, setP] = useState(null);
  const [theme, setTheme] = useState('light');
  const [billingMsg, setBillingMsg] = useState('');
  useEffect(() => { if (me && !p) setP(me.profile || {}); }, [me]); // eslint-disable-line
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme || 'light');
    const b = new URLSearchParams(location.search).get('billing');
    if (b === 'success') setBillingMsg('Welcome to Premium! It may take a few seconds to activate.');
  }, []);
  const save = useAction(async () => setMe(await api('/api/me', { method: 'PUT', body: { profile: p } })));
  const portal = useAction(() => api('/api/stripe/portal').then((d) => (location.href = d.url)));
  const wipe = useAction(async () => { if (confirm('Delete all your analyses, plan and chat history?')) await api('/api/analyses', { method: 'DELETE' }); });
  const del = useAction(async () => {
    if (!confirm('Permanently delete your account and all data? This cannot be undone.')) return;
    await api('/api/me', { method: 'DELETE' }); signOut({ callbackUrl: '/login' });
  });
  const flip = () => { const t = theme === 'dark' ? 'light' : 'dark'; setTheme(t); document.documentElement.dataset.theme = t; try { localStorage.setItem('theme', t); } catch {} };

  if (!me) return <div className="skel" style={{ height: 200 }} />;
  return (
    <div className="stack">
      <Header title="Profile" sub={me.email} right={<button className="btn ghost sm" onClick={flip}>{theme === 'dark' ? '☀️ Light' : '🌙 Dark'}</button>} />
      {billingMsg && <div className="note ok">{billingMsg}</div>}

      <div className="card stack">
        <div className="row between"><h2>Membership</h2>{me.premium && <span className="badge">{me.lifetime ? 'Lifetime' : 'Premium'}</span>}</div>
        {me.lifetime ? <p className="small">✨ Lifetime Premium — unlocked {new Date(me.lifetimeSince).toLocaleDateString()}. You will never be charged a subscription fee.</p>
          : me.premium ? (
            <>
              <p className="small">{me.subStatus === 'trialing' ? 'Free trial' : 'Premium'} · $1.99/month{me.subPeriodEnd && ` · renews ${new Date(me.subPeriodEnd).toLocaleDateString()}`}</p>
              <button className="btn ghost block" disabled={portal.loading} onClick={() => portal.run()}>Manage or cancel subscription</button>
              <ErrorNote error={portal.error} />
              <PromoBox onRedeemed={reload} />
            </>
          ) : (
            <>
              {me.hasBilling && <button className="btn ghost sm" onClick={() => portal.run()}>Billing history</button>}
              <Paywall />
            </>
          )}
      </div>

      <div className="card stack">
        <h2>Your preferences</h2>
        {p && STEPS.map((s) => <div key={s.t} className="stack"><h3>{s.t}</h3><ProfileFields step={s} p={p} set={setP} /></div>)}
        <button className="btn accent block" disabled={save.loading} onClick={() => save.run()}>{save.loading ? 'Saving…' : 'Save preferences'}</button>
        {save.data && !save.loading && <div className="note ok small">Saved. Refresh your plan on Home to use the changes.</div>}
        <ErrorNote error={save.error} />
      </div>

      <div className="card stack">
        <h2>Privacy & data</h2>
        <label className="row small"><input type="checkbox" checked={me.memoryEnabled}
          onChange={async (e) => setMe(await api('/api/me', { method: 'PUT', body: { memoryEnabled: e.target.checked } }))} />
          Let the AI coach remember my preferences and past recommendations</label>
        <p className="tiny muted">Photos are analyzed in the moment and never stored by BP Glow. Only text results are saved, and you can delete them anytime.</p>
        <button className="btn ghost block" onClick={() => wipe.run()}>Delete analyses, plan & chat</button>
        <button className="btn danger block" onClick={() => del.run()}>Delete my account</button>
        <ErrorNote error={wipe.error || del.error} />
      </div>

      <button className="btn ghost block" onClick={() => signOut({ callbackUrl: '/login' })}>Log out</button>
    </div>
  );
}
