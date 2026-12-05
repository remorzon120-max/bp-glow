'use client';
import { useState } from 'react';
import { api, useAction, Loader, ErrorNote, PhotoPicker, Consent, Header, List } from '@/components/ui';

export default function Face() {
  const [img, setImg] = useState(null);
  const [consent, setConsent] = useState(false);
  const [notes, setNotes] = useState('');
  const a = useAction(() => api('/api/ai/face', { body: { image: img, consent, notes } }));
  const r = a.data;

  return (
    <div className="stack">
      <Header title="Face & Hair" sub="Face shape estimate, haircuts, brows & grooming." />
      <div className="card stack">
        <PhotoPicker onChange={setImg} label="Front-facing selfie, hair pulled back, good light" />
        <textarea className="input" placeholder="Hair preferences (optional): e.g. low maintenance, want to grow it out, curly-friendly…" value={notes} onChange={(e) => setNotes(e.target.value)} />
        <Consent checked={consent} onChange={setConsent} />
        <button className="btn accent block" disabled={!img || !consent || a.loading} onClick={() => a.run()}>Analyze my face</button>
      </div>
      {a.loading && <Loader messages={['Estimating face shape…', 'Matching haircuts…', 'Checking brows & grooming…']} />}
      <ErrorNote error={a.error} />

      {r && !a.loading && (
        <>
          <div className="card hero stack" style={{ gap: 6 }}>
            <span className="tiny" style={{ fontWeight: 700, letterSpacing: '.06em', opacity: .85 }}>ESTIMATED FACE SHAPE</span>
            <h1 style={{ textTransform: 'capitalize' }}>{r.face_shape}</h1>
            <p className="small">{r.shape_notes}</p>
            <span className="tiny" style={{ opacity: .85 }}>Confidence: {r.confidence} · {r.disclaimer || 'This is an estimate, not a definitive measurement.'}</span>
          </div>
          <div className="card stack">
            <div className="row between"><h2>Haircuts for you</h2><span className="chip acc">{r.length_suggestion}</span></div>
            {r.haircuts?.map((h) => <Haircut key={h.name} h={h} img={img} consent={consent} />)}
          </div>
          {[['Eyebrows', r.eyebrows], ['Facial hair', r.facial_hair], ['Skin (visible, general)', r.skin_observations], ['Grooming', r.grooming]]
            .filter(([, v]) => v?.length).map(([t, v]) => <div className="card stack" key={t}><h2>{t}</h2><List items={v} /></div>)}
        </>
      )}
    </div>
  );
}

function Haircut({ h, img, consent }) {
  const p = useAction(() => api('/api/hair-preview', { body: { image: img, style: h.name, consent } }));
  return (
    <div className="recipe stack" style={{ gap: 8 }}>
      <div className="row between"><h3>{h.name}</h3><span className="chip">{h.length}</span></div>
      <p className="small muted">{h.why}</p>
      <List items={h.styling_tips} />
      {h.maintenance && <p className="tiny muted">Maintenance: {h.maintenance}</p>}
      <div className="row wrap">
        <a className="btn ghost sm" target="_blank" rel="noreferrer" href={`https://www.pinterest.com/search/pins/?q=${encodeURIComponent(h.name + ' haircut')}`}>Inspiration photos ↗</a>
        <button className="btn sm" disabled={p.loading} onClick={() => p.run()}>{p.loading ? 'Generating…' : 'Preview on me'}</button>
      </div>
      {p.loading && <div className="skel" style={{ height: 200 }} />}
      <ErrorNote error={p.error} />
      {p.data?.image && (
        <div className="stack" style={{ gap: 4 }}>
          <img src={p.data.image} alt={`AI preview: ${h.name}`} style={{ width: '100%', borderRadius: 16 }} />
          <span className="tiny muted">AI-generated preview. Real results depend on your hair and stylist.</span>
        </div>
      )}
    </div>
  );
}
