'use client';
import { useState } from 'react';
import { api, useAction, Loader, ErrorNote, PhotoPicker, Consent, Header, List, Seg, Field } from '@/components/ui';

export default function Nutrition() {
  const [tab, setTab] = useState('fridge');
  return (
    <div className="stack">
      <Header title="Nutrition" sub="Balanced meals from what you have — and a smart grocery list." />
      <div className="tabs">{[['fridge', 'Fridge scanner'], ['grocery', 'Grocery budget']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'fridge' ? <Fridge /> : <Grocery />}
    </div>
  );
}

function Fridge() {
  const [images, setImages] = useState([]);
  const [consent, setConsent] = useState(false);
  const [f, setF] = useState({ foods: '', prefs: '', restrictions: '' });
  const a = useAction(() => api('/api/ai/fridge', { body: { ...f, images, consent } }));
  const r = a.data;
  return (
    <>
      <div className="card stack">
        <PhotoPicker multiple capture="environment" onChange={setImages} label="Snap your fridge, pantry or ingredients (up to 4)" />
        {images.length > 0 && <Consent checked={consent} onChange={setConsent} />}
        <textarea className="input" placeholder="Or type what you have: eggs, spinach, rice, chicken thighs…" value={f.foods} onChange={(e) => setF({ ...f, foods: e.target.value })} />
        <input className="input" placeholder="Food preferences (e.g. spicy, quick meals)" value={f.prefs} onChange={(e) => setF({ ...f, prefs: e.target.value })} />
        <input className="input" placeholder="Dietary restrictions / allergies" value={f.restrictions} onChange={(e) => setF({ ...f, restrictions: e.target.value })} />
        <button className="btn accent block" disabled={a.loading || (!images.length && !f.foods.trim()) || (images.length > 0 && !consent)} onClick={() => a.run()}>Create meals</button>
      </div>
      {a.loading && <Loader messages={['Spotting ingredients…', 'Balancing protein, carbs & veggies…', 'Writing recipes…']} />}
      <ErrorNote error={a.error} />
      {r && !a.loading && (
        <>
          <div className="card stack"><h2>Found {r.ingredients?.length} ingredients</h2><div className="chips">{r.ingredients?.map((x) => <span key={x} className="chip">{x}</span>)}</div></div>
          {['breakfast', 'lunch', 'dinner', 'snack'].map((k) => r.meals?.[k] && <Recipe key={k} label={k} m={r.meals[k]} />)}
          {r.waste_tips?.length > 0 && <div className="card stack"><h2>Avoid waste</h2><List items={r.waste_tips} /></div>}
          <p className="tiny muted">{r.note || 'Nutrition and costs are estimates.'}</p>
        </>
      )}
    </>
  );
}

function Recipe({ label, m }) {
  const n = m.nutrition || {};
  return (
    <div className="card stack">
      <span className="chip acc" style={{ alignSelf: 'flex-start', textTransform: 'capitalize' }}>{label}</span>
      <div className="row between"><h2>{m.name}</h2><span className="muted small">{m.prep_minutes} min · ~${m.est_cost_usd}</span></div>
      <div className="kv">{[['kcal', n.calories], ['protein', n.protein_g + 'g'], ['carbs', n.carbs_g + 'g'], ['fat', n.fat_g + 'g']].map(([k, v]) => <div key={k}><b>{v}</b>{k}</div>)}</div>
      <details><summary className="small" style={{ cursor: 'pointer', fontWeight: 700 }}>Ingredients & steps</summary>
        <div className="stack" style={{ marginTop: 8 }}><List items={m.ingredients} /><ol className="list">{m.steps?.map((s, i) => <li key={i}>{s}</li>)}</ol></div>
      </details>
      {m.substitutions?.length > 0 && <p className="tiny muted">Swaps: {m.substitutions.join(' · ')}</p>}
    </div>
  );
}

const STORES = ['Walmart', 'Target', 'Kroger', 'Safeway', 'Costco', 'Aldi', 'Other'];

function Grocery() {
  const [f, setF] = useState({ budget: 40, store: 'Walmart', other: '', area: '', days: 'Me, 5 days', restrictions: '', have: '' });
  const [loc, setLoc] = useState('');
  const a = useAction(() => api('/api/ai/grocery', { body: { ...f, store: f.store === 'Other' ? f.other || 'Any grocery store' : f.store, area: f.area || loc } }));
  const useLocation = () => navigator.geolocation?.getCurrentPosition(
    (p) => setLoc(`approx. ${p.coords.latitude.toFixed(1)}, ${p.coords.longitude.toFixed(1)}`),
    () => setLoc(''), { maximumAge: 600000 });
  const r = a.data;
  return (
    <>
      <div className="card stack">
        <Field label={`Budget: $${f.budget}`}><input type="range" min="10" max="200" step="5" value={f.budget} onChange={(e) => setF({ ...f, budget: +e.target.value })} /></Field>
        <Field label="Store"><Seg options={STORES} value={f.store} onChange={(v) => setF({ ...f, store: v })} /></Field>
        {f.store === 'Other' && <input className="input" placeholder="Store name" value={f.other} onChange={(e) => setF({ ...f, other: e.target.value })} />}
        <div className="row">
          <input className="input" placeholder="City or ZIP (optional)" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} />
          <button className="btn ghost sm" onClick={useLocation} title="Uses approximate location only when you tap">📍</button>
        </div>
        {loc && !f.area && <span className="tiny muted">Using {loc} (only sent with this request)</span>}
        <input className="input" placeholder="Who & how long (e.g. me, 5 days)" value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} />
        <input className="input" placeholder="Restrictions / allergies" value={f.restrictions} onChange={(e) => setF({ ...f, restrictions: e.target.value })} />
        <input className="input" placeholder="Already have at home (optional)" value={f.have} onChange={(e) => setF({ ...f, have: e.target.value })} />
        <button className="btn accent block" disabled={a.loading} onClick={() => a.run()}>Build grocery list</button>
      </div>
      {a.loading && <Loader messages={['Stretching your budget…', 'Planning balanced meals…', 'Estimating totals…']} />}
      <ErrorNote error={a.error} />
      {r && !a.loading && (
        <>
          <div className="card hero row between"><div><span className="tiny" style={{ fontWeight: 700, opacity: .85 }}>ESTIMATED TOTAL · {r.store}</span><h1>${Number(r.est_total_usd).toFixed(2)}</h1></div><span className="small">of ${r.budget_usd}</span></div>
          <div className="card">
            <table className="t"><thead><tr><th>Item</th><th>Qty</th><th>Est.</th></tr></thead>
              <tbody>{r.items?.map((x, i) => <tr key={i}><td>{x.name}</td><td className="muted">{x.qty}</td><td>${Number(x.est_price_usd).toFixed(2)}</td></tr>)}</tbody>
            </table>
            <p className="tiny muted" style={{ marginTop: 10 }}>⚠️ {r.price_note || 'Estimated prices, not live store prices.'}</p>
          </div>
          <div className="card stack"><h2>Meals you can make</h2>{r.meals?.map((m, i) => <p key={i} className="small"><b>{m.name}</b> <span className="muted">— {m.uses?.join(', ')}</span></p>)}</div>
          <div className="card stack"><h2>Swaps & saving tips</h2><List items={r.substitutions} /><h3>Avoid waste</h3><List items={r.waste_tips} /></div>
        </>
      )}
    </>
  );
}
