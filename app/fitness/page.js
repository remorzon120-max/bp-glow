'use client';
import { useState } from 'react';
import { api, useAction, useFetch, Loader, ErrorNote, Header, List, Seg, Field } from '@/components/ui';

export default function Fitness() {
  const [tab, setTab] = useState('plan');
  return (
    <div className="stack">
      <Header title="Fitness" sub="Healthy, sustainable progress." />
      <div className="tabs">{[['plan', 'Plan'], ['log', 'Progress'], ['viz', 'Visualize']].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'plan' && <Plan />}
      {tab === 'log' && <Progress />}
      {tab === 'viz' && <Avatar />}
    </div>
  );
}

function Plan() {
  const [f, setF] = useState({ goal: 'General fitness', level: 'Beginner', place: 'Home', days: 3, minutes: 30, notes: '' });
  const a = useAction(() => api('/api/ai/fitness', { body: f }));
  const s = (k) => (v) => setF({ ...f, [k]: v });
  const r = a.data;
  return (
    <>
      <div className="card stack">
        <Field label="Goal"><Seg options={['Build muscle', 'Improve strength', 'Cardio fitness', 'General fitness', 'Healthier habits']} value={f.goal} onChange={s('goal')} /></Field>
        <Field label="Level"><Seg options={['Beginner', 'Intermediate', 'Advanced']} value={f.level} onChange={s('level')} /></Field>
        <Field label="Where"><Seg options={['Home', 'Gym']} value={f.place} onChange={s('place')} /></Field>
        <Field label={`Days per week: ${f.days}`}><input type="range" min="2" max="6" value={f.days} onChange={(e) => s('days')(+e.target.value)} /></Field>
        <Field label={`Minutes per session: ${f.minutes}`}><input type="range" min="15" max="75" step="5" value={f.minutes} onChange={(e) => s('minutes')(+e.target.value)} /></Field>
        <input className="input" placeholder="Equipment / injuries / notes (optional)" value={f.notes} onChange={(e) => s('notes')(e.target.value)} />
        <button className="btn accent block" disabled={a.loading} onClick={() => a.run()}>Build my weekly plan</button>
      </div>
      {a.loading && <Loader messages={['Planning your week…', 'Balancing training & rest…']} />}
      <ErrorNote error={a.error} />
      {r && !a.loading && (
        <>
          <div className="card hero stack" style={{ gap: 6 }}><h2>{r.goal} · {r.level}</h2><p className="small">{r.summary}</p></div>
          {r.warmup?.length > 0 && <div className="card stack"><h2>Warm-up</h2><List items={r.warmup} /></div>}
          {r.week?.map((d) => (
            <div className="card stack" key={d.day}>
              <div className="row between"><h2>{d.day}</h2><span className="chip acc">{d.focus} · {d.duration_min} min</span></div>
              {d.exercises?.map((x) => (
                <details key={x.name} className="recipe">
                  <summary className="row between" style={{ cursor: 'pointer' }}><b>{x.name}</b><span className="muted small">{x.sets}×{x.reps} · rest {x.rest_sec}s</span></summary>
                  <div className="stack" style={{ gap: 6, marginTop: 8 }}>
                    <List items={x.cues} />
                    <p className="tiny muted">Easier: {x.easier} · Harder: {x.harder}</p>
                    <a className="btn ghost sm" style={{ alignSelf: 'flex-start' }} target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(x.name + ' proper form')}`}>▶ Watch demonstration</a>
                  </div>
                </details>
              ))}
            </div>
          ))}
          <div className="card stack"><h2>Progression</h2><p className="small">{r.progression}</p><h3>Safety</h3><List items={r.safety} /></div>
        </>
      )}
    </>
  );
}

function Progress() {
  const [logs, reload] = useFetch('/api/workouts');
  const [f, setF] = useState({ exercise: '', weight: '', reps: '', sets: '', minutes: '' });
  const save = useAction(async () => { await api('/api/workouts', { body: f }); setF({ ...f, weight: '', reps: '', sets: '', minutes: '' }); await reload(); });
  const names = [...new Set((logs || []).map((l) => l.exercise))];
  const [sel, setSel] = useState('');
  const ex = sel || names[0];
  const pts = (logs || []).filter((l) => l.exercise === ex && l.weight).reverse();
  return (
    <>
      <div className="card stack">
        <h2>Log a workout</h2>
        <input className="input" list="ex" placeholder="Exercise (e.g. Push-ups, Squat, Run)" value={f.exercise} onChange={(e) => setF({ ...f, exercise: e.target.value })} />
        <datalist id="ex">{names.map((n) => <option key={n} value={n} />)}</datalist>
        <div className="row">{[['weight', 'lb'], ['sets', 'sets'], ['reps', 'reps'], ['minutes', 'min']].map(([k, p]) => (
          <input key={k} className="input" inputMode="decimal" placeholder={p} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
        ))}</div>
        <button className="btn accent block" disabled={!f.exercise.trim() || save.loading} onClick={() => save.run()}>Save</button>
        <ErrorNote error={save.error} />
      </div>
      {names.length > 0 && (
        <div className="card stack">
          <h2>Strength tracking</h2>
          <Seg options={names.slice(0, 8)} value={ex} onChange={setSel} />
          {pts.length > 1 ? <Spark pts={pts.map((p) => p.weight)} labels={pts.map((p) => p.day.slice(5))} /> : <p className="muted small">Log {ex} with a weight at least twice to see your trend.</p>}
        </div>
      )}
      <div className="card">
        <h2>History</h2>
        {!logs ? <div className="skel" /> : logs.length ? logs.slice(0, 30).map((l) => (
          <div key={l.id} className="task" style={{ cursor: 'default' }}>
            <div className="stack" style={{ gap: 0 }}><b className="small">{l.exercise}</b><span className="tiny muted">{[l.weight && `${l.weight} lb`, l.sets && `${l.sets} sets`, l.reps && `${l.reps} reps`, l.minutes && `${l.minutes} min`].filter(Boolean).join(' · ')}</span></div>
            <span className="tiny muted" style={{ marginLeft: 'auto' }}>{l.day}</span>
            <button className="btn ghost sm" aria-label="Delete" onClick={() => api(`/api/workouts?id=${l.id}`, { method: 'DELETE' }).then(reload)}>✕</button>
          </div>
        )) : <p className="muted small">No workouts logged yet.</p>}
      </div>
    </>
  );
}

function Spark({ pts, labels }) {
  const W = 320, H = 120, lo = Math.min(...pts), hi = Math.max(...pts), k = hi - lo || 1;
  const xy = pts.map((v, i) => [(i / (pts.length - 1)) * (W - 20) + 10, H - 20 - ((v - lo) / k) * (H - 40)]);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%' }}>
      <defs><linearGradient id="sg" x1="0" x2="1"><stop offset="0" stopColor="#8b7cf6" /><stop offset="1" stopColor="#5b8cff" /></linearGradient></defs>
      <polyline fill="none" stroke="url(#sg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={xy.map((p) => p.join(',')).join(' ')} />
      {xy.map(([x, y], i) => <g key={i}><circle cx={x} cy={y} r="4" fill="#5b8cff" /><text x={x} y={y - 9} fontSize="10" textAnchor="middle" fill="currentColor">{pts[i]}</text><text x={x} y={H - 4} fontSize="9" textAnchor="middle" fill="currentColor" opacity=".5">{labels[i]}</text></g>)}
    </svg>
  );
}

// Illustrative avatar only. Ranges are deliberately modest: no extreme bodies.
function Avatar() {
  const [m, setM] = useState(30);
  const [c, setC] = useState(40);
  const sh = 46 + m * 0.12, arm = 9 + m * 0.05, waist = 34 - c * 0.04, post = 2 - c * 0.02;
  return (
    <div className="card stack">
      <div className="note info small"><b>Illustrative only.</b> This avatar visualizes goals in a general way. It is not a prediction of how your body will look.</div>
      <div className="avatar" style={{ display: 'grid', placeItems: 'center' }}>
        <svg viewBox="0 0 200 300" style={{ maxWidth: 220 }}>
          <defs><linearGradient id="av" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#8b7cf6" /><stop offset="1" stopColor="#5b8cff" /></linearGradient></defs>
          <g transform={`rotate(${post} 100 150)`} fill="url(#av)">
            <circle cx="100" cy="42" r="22" />
            <path d={`M${100 - sh} 80 Q100 ${70} ${100 + sh} 80 L${100 + waist} 170 L${100 - waist} 170 Z`} />
            <rect x={100 - sh - arm + 2} y="82" width={arm} height="90" rx={arm / 2} />
            <rect x={100 + sh - 2} y="82" width={arm} height="90" rx={arm / 2} />
            <rect x={100 - waist + 2} y="168" width={waist - 6} height="110" rx="12" />
            <rect x={104} y="168" width={waist - 6} height="110" rx="12" />
          </g>
        </svg>
      </div>
      <label className="field">Strength & muscle focus<input type="range" min="0" max="100" value={m} onChange={(e) => setM(+e.target.value)} /></label>
      <label className="field">Cardio & posture focus<input type="range" min="0" max="100" value={c} onChange={(e) => setC(+e.target.value)} /></label>
      <p className="tiny muted">Real change is gradual and different for everyone. Aim for consistency, sleep and balanced meals — not perfection.</p>
    </div>
  );
}
