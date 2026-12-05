'use client';
import { useState } from 'react';
import { api, useAction, Loader, ErrorNote, PhotoPicker, Consent, Header, List, Seg, Field } from '@/components/ui';

const BUDGETS = ['Under $15', '$15–$30', '$30–$50', '$50+'];

export default function Skincare() {
  const [img, setImg] = useState(null);
  const [consent, setConsent] = useState(false);
  const [budget, setBudget] = useState('$15–$30');
  const [notes, setNotes] = useState('');
  const a = useAction(() => api('/api/ai/skin', { body: { image: img, consent, budget, notes } }));
  const r = a.data;

  return (
    <div className="stack">
      <Header title="Skincare" sub="A routine built for your skin and budget." />
      <div className="card stack">
        <PhotoPicker onChange={setImg} label="Optional: clean face, no makeup, natural light" />
        {img && <Consent checked={consent} onChange={setConsent} />}
        <Field label="Budget"><Seg options={BUDGETS} value={budget} onChange={setBudget} /></Field>
        <textarea className="input" placeholder="What bothers you? (e.g. shiny by noon, flaky cheeks, breakouts on chin)" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <button className="btn accent block" disabled={(img && !consent) || (!img && !notes.trim()) || a.loading} onClick={() => a.run()}>Build my routine</button>
        <p className="tiny muted">BP Glow gives general cosmetic guidance and does not diagnose skin conditions.</p>
      </div>
      {a.loading && <Loader messages={['Looking at visible skin…', 'Picking products in budget…', 'Writing AM & PM steps…']} />}
      <ErrorNote error={a.error} />

      {r && !a.loading && (
        <>
          {r.observations?.length > 0 && (
            <div className="card stack">
              <div className="row between"><h2>What we noticed</h2>{r.skin_type_estimate && <span className="chip acc">{r.skin_type_estimate}</span>}</div>
              {r.observations.map((o, i) => <p key={i} className="small"><b>{o.concern}</b>{o.area ? ` · ${o.area}` : ''} — <span className="muted">{o.note}</span></p>)}
            </div>
          )}
          <Routine title="☀️ Morning" steps={r.morning} />
          <Routine title="🌙 Night" steps={r.night} />
          <div className="card stack">
            <div className="row between"><h2>Budget</h2><b>{r.est_routine_total_usd}</b></div>
            <h3>Affordable alternatives</h3><List items={r.affordable_alternatives} />
            <p className="tiny muted">Prices are estimates and vary by store.</p>
          </div>
          <div className="card stack"><h2>Use safely</h2><List items={r.safety} /></div>
          <div className="note info small"><b>See a dermatologist if:</b><List items={r.see_dermatologist_if} /><p className="tiny" style={{ marginTop: 6 }}>{r.disclaimer}</p></div>
        </>
      )}
    </div>
  );
}

function Routine({ title, steps }) {
  if (!steps?.length) return null;
  return (
    <div className="card stack">
      <h2>{title}</h2>
      {steps.map((s, i) => (
        <div key={i} className="row" style={{ alignItems: 'flex-start' }}>
          <span className="chip acc">{i + 1}</span>
          <div className="stack" style={{ gap: 2 }}>
            <b>{s.step} <span className="muted small">· {s.product_type}</span></b>
            <span className="small">{(s.example_products || []).join(' · ')} <span className="muted">({s.est_price_usd})</span></span>
            <span className="tiny muted">{s.how_to_use}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
