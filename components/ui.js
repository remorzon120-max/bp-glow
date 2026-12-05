'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export async function api(path, { method = 'POST', body } = {}) {
  const r = await fetch(path, { method, headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401 && typeof window !== 'undefined') window.location.href = '/login';
    const e = new Error(d.error || (r.status === 504 ? 'The AI took too long. Please try again.' : `Something went wrong (error ${r.status}). Please try again.`));
    Object.assign(e, { status: r.status, data: d });
    throw e;
  }
  return d;
}

export function useAction(fn) {
  const [s, set] = useState({ loading: false, error: null, data: null });
  const run = async (...a) => {
    set((p) => ({ ...p, loading: true, error: null }));
    try { const data = await fn(...a); set({ loading: false, error: null, data }); return data; }
    catch (error) { set((p) => ({ ...p, loading: false, error })); }
  };
  return { ...s, run, set };
}

export function useFetch(path, deps = []) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const load = () => api(path, { method: 'GET' }).then(setD).catch(setErr);
  useEffect(() => { load(); }, deps); // eslint-disable-line
  return [d, load, err, setD];
}

export const Seg = ({ options, value, onChange, multi }) => (
  <div className="seg">
    {options.map((o) => {
      const [v, l] = Array.isArray(o) ? o : [o, o];
      const on = multi ? (value || []).includes(v) : value === v;
      return (
        <button type="button" key={v} className={on ? 'on' : ''}
          onClick={() => onChange(multi ? (on ? value.filter((x) => x !== v) : [...(value || []), v]) : v)}>{l}</button>
      );
    })}
  </div>
);

export const Field = ({ label, children }) => <label className="field">{label}{children}</label>;

export const List = ({ items }) => items?.length ? <ul className="list">{items.map((t, i) => <li key={i}>{t}</li>)}</ul> : null;

export function Loader({ messages = ['Thinking…'] }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % messages.length), 1800); return () => clearInterval(t); }, [messages.length]);
  return (
    <div className="card loader" role="status">
      <div className="orb" />
      <p className="muted small">{messages[i]}</p>
      <div style={{ width: '100%' }} className="stack"><div className="skel" /><div className="skel" style={{ width: '70%' }} /></div>
    </div>
  );
}

// Shows the right thing for each failure: paywall (402), setup hint (503), or message.
export function ErrorNote({ error }) {
  if (!error) return null;
  if (error.status === 402) return <Paywall />;
  return <div className={`note ${error.status === 503 ? 'info' : 'err'}`}>{error.message}</div>;
}

export function Paywall() {
  const buy = useAction(() => api('/api/stripe/checkout').then((d) => (window.location.href = d.url)));
  return (
    <div className="card stack">
      <span className="badge">Premium</span>
      <h2>Unlock every AI tool for $1.99/month</h2>
      <p className="muted small">Face & hairstyle analysis, skincare routines, fridge scanner, grocery planner, workout plans, your Glow-Up Plan and the AI coach. 7-day free trial for new members. Cancel anytime.</p>
      <button className="btn accent block" disabled={buy.loading} onClick={() => buy.run()}>{buy.loading ? 'Opening checkout…' : 'Start free trial'}</button>
      <ErrorNote error={buy.error} />
      <PromoBox onRedeemed={() => setTimeout(() => location.reload(), 3500)} />
    </div>
  );
}

export function PromoBox({ onRedeemed, compact }) {
  const [code, setCode] = useState('');
  const [st, setSt] = useState(null);
  const [won, setWon] = useState(false);
  const act = useAction(async () => {
    const r = await api('/api/promo', { body: { code } });
    setWon(true); setSt((s) => ({ ...s, remaining: r.remaining, active: r.remaining > 0 })); onRedeemed?.(r);
  });
  useEffect(() => { api('/api/promo?code=ZAVEON464', { method: 'GET' }).then(setSt).catch(() => {}); }, []);
  if (won) return <PromoWin />;
  const ended = st && st.remaining <= 0;
  return (
    <div className="stack" style={{ gap: 10 }}>
      {!compact && <div className="divider">Have a promo code?</div>}
      {st && <div className="note info small row between"><span>Lifetime Passes Remaining</span><span className="counter">{st.remaining}/{st.max}</span></div>}
      {ended ? <div className="note small">This exclusive lifetime offer has ended.</div> : (
        <div className="row">
          <input className="input" placeholder="Enter your code" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" />
          <button className="btn" disabled={!code.trim() || act.loading} onClick={() => act.run()}>{act.loading ? '…' : 'Redeem'}</button>
        </div>
      )}
      {act.error && <div className="note err small">{act.error.message}</div>}
    </div>
  );
}

export const PromoWin = () => (
  <div className="promo-win stack" style={{ gap: 8 }}>
    <div style={{ fontSize: 40 }}>🎉</div>
    <h2>YOU GOT LIFETIME PREMIUM!</h2>
    <p className="small" style={{ opacity: .9 }}>Congratulations! You’ve unlocked BP Glow Premium forever. You will never be charged a subscription fee.</p>
  </div>
);

export function PhotoPicker({ onChange, multiple, label = 'Tap to take or upload a photo', capture = 'user' }) {
  const ref = useRef();
  const [previews, setPreviews] = useState([]);
  const pick = async (files) => {
    const imgs = await Promise.all([...files].slice(0, multiple ? 4 : 1).map(resize));
    setPreviews(imgs); onChange(multiple ? imgs : imgs[0]);
  };
  return (
    <div className="stack" style={{ gap: 8 }}>
      <div className="photo" onClick={() => ref.current.click()}>
        {!multiple && previews[0] ? <img src={previews[0]} alt="Your upload" /> : (
          <div className="muted small" style={{ textAlign: 'center', padding: 20 }}>📷<br />{label}</div>
        )}
      </div>
      {multiple && previews.length > 0 && <div className="thumbs">{previews.map((p, i) => <img key={i} src={p} alt="" />)}</div>}
      <input ref={ref} type="file" accept="image/*" capture={capture} multiple={multiple} hidden onChange={(e) => e.target.files.length && pick(e.target.files)} />
    </div>
  );
}

// Downscale on-device before upload: faster, cheaper, more private.
function resize(file, max = 1280) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      res(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(file);
  });
}

export const Consent = ({ checked, onChange, text = 'I consent to BP Glow sending this photo to its AI provider for analysis. Photos are not stored.' }) => (
  <label className="row small muted" style={{ alignItems: 'flex-start' }}>
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ marginTop: 3 }} />
    <span>{text}</span>
  </label>
);

export const Header = ({ title, sub, right }) => (
  <div className="row between" style={{ alignItems: 'flex-end', marginBottom: 4 }}>
    <div><h1>{title}</h1>{sub && <p className="muted small" style={{ marginTop: 4 }}>{sub}</p>}</div>{right}
  </div>
);

export const Back = () => <Link href="/" className="muted small">← Home</Link>;
