'use client';
import Link from 'next/link';
import { api, useFetch, useAction, Loader, ErrorNote, List } from '@/components/ui';
import { Icon } from '@/components/Shell';

const KIND = { face: ['Face analysis', '/face'], skin: ['Skincare routine', '/skincare'], fridge: ['Fridge meals', '/nutrition'], grocery: ['Grocery plan', '/nutrition'], fitness: ['Workout plan', '/fitness'], plan: ['Glow-Up Plan', '/'] };
const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function Home() {
  const [d, reload, , setD] = useFetch('/api/plan');
  const gen = useAction(async () => { await api('/api/ai/plan', { body: {} }); await reload(); });

  if (!d) return <div className="stack"><div className="skel" style={{ height: 32, width: '60%' }} /><Loader messages={['Loading your glow-up…']} /></div>;

  const toggle = async (id, done) => {
    const key = id.startsWith('w') ? 'doneThisWeek' : 'doneToday';
    setD({ ...d, [key]: done ? [...d[key], id] : d[key].filter((x) => x !== id) });
    await api('/api/plan', { body: { taskId: id, done } }).catch(() => reload());
  };
  const plan = d.plan;
  const daily = plan?.daily || [];
  const pct = daily.length ? Math.round((d.doneToday.filter((x) => daily.some((t) => t.id === x)).length / daily.length) * 100) : 0;
  const max = Math.max(1, ...d.week.map((w) => w.tasks + w.workouts));
  const hour = new Date().getHours();

  return (
    <div className="stack">
      <div>
        <p className="muted small">{hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'}</p>
        <h1>{d.name ? `Hey, ${d.name}` : 'Welcome back'} <span className="grad-text">✦</span></h1>
      </div>

      {!d.onboarded && (
        <Link href="/onboarding" className="card hero stack" style={{ textDecoration: 'none' }}>
          <h2>Set up your Glow-Up Plan</h2>
          <p className="muted small">Answer a few quick questions and BP Glow builds your personal routine.</p>
          <span className="btn" style={{ background: '#fff', color: '#000', alignSelf: 'flex-start' }}>Start (1 min) →</span>
        </Link>
      )}

      {plan ? (
        <div className="card hero row" style={{ gap: 16 }}>
          <div className="ring" style={{ '--p': pct }}><span>{pct}%</span></div>
          <div className="stack" style={{ gap: 4 }}>
            <span className="tiny" style={{ opacity: .85, fontWeight: 700, letterSpacing: '.06em' }}>MY GLOW-UP PLAN</span>
            <h3 style={{ fontSize: 17 }}>{plan.headline}</h3>
            <p className="small muted">{pct === 100 ? 'All done today. Proud of you!' : 'Today’s progress'}</p>
          </div>
        </div>
      ) : d.onboarded && (
        <div className="card stack">
          <h2>Generate your Glow-Up Plan</h2>
          <p className="muted small">AI combines your profile and recent analyses into daily tasks and weekly goals.</p>
          {gen.loading ? <Loader messages={['Building your plan…', 'Balancing skin, hair, fitness & food…']} /> :
            <button className="btn accent block" onClick={() => gen.run()}>Create my plan</button>}
          <ErrorNote error={gen.error} />
        </div>
      )}

      {plan && (
        <div className="card">
          <div className="row between"><h2>Today</h2><span className="muted small">{d.doneToday.length}/{daily.length}</span></div>
          {daily.map((t) => <Task key={t.id} t={t} done={d.doneToday.includes(t.id)} onToggle={toggle} />)}
        </div>
      )}

      {plan?.weekly?.length > 0 && (
        <div className="card">
          <h2>This week’s goals</h2>
          {plan.weekly.map((t) => <Task key={t.id} t={t} done={d.doneThisWeek.includes(t.id)} onToggle={toggle} />)}
        </div>
      )}

      <div className="card stack">
        <div className="row between"><h2>Weekly activity</h2><span className="muted small">tasks + workouts</span></div>
        <div className="bars">
          {d.week.map((w) => (
            <div key={w.day}><i style={{ height: `${((w.tasks + w.workouts) / max) * 100}%` }} title={`${w.tasks} tasks, ${w.workouts} workouts`} /><span>{DAYS[new Date(w.day + 'T12:00').getDay()]}</span></div>
          ))}
        </div>
      </div>

      <div className="row wrap" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {[['/face', 'face', 'Face & hair'], ['/skincare', 'skin', 'Skin routine'], ['/nutrition', 'food', 'Fridge scan'], ['/fitness', 'fit', 'Workouts']].map(([h, i, l]) => (
          <Link key={h} href={h} className="card flat row" style={{ textDecoration: 'none', padding: 14 }}><span style={{ color: "var(--accent)", display: "flex" }}><Icon n={i} /></span><b className="small">{l}</b></Link>
        ))}
      </div>

      {plan && (
        <div className="card stack">
          <h2>Personalized recommendations</h2>
          {[['Skincare', plan.skincare], ['Hair', plan.hair], ['Grooming', plan.grooming], ['Fitness', plan.fitness], ['Nutrition', plan.nutrition], ['Habits', plan.habits]]
            .filter(([, v]) => v?.length).map(([k, v]) => <div key={k}><h3>{k}</h3><List items={v} /></div>)}
          <button className="btn ghost sm" onClick={() => gen.run()} disabled={gen.loading}>{gen.loading ? 'Refreshing…' : '↻ Refresh plan'}</button>
        </div>
      )}

      <div className="card">
        <h2 style={{ marginBottom: 6 }}>Recent AI analyses</h2>
        {d.recent.length ? d.recent.map((r) => (
          <Link key={r.id} href={KIND[r.kind]?.[1] || '/'} className="task" style={{ textDecoration: 'none' }}>
            <div className="stack" style={{ gap: 0 }}><b className="small">{KIND[r.kind]?.[0] || r.kind}</b><span className="tiny muted">{r.summary}</span></div>
            <span className="tiny muted" style={{ marginLeft: 'auto' }}>{new Date(r.created_at).toLocaleDateString()}</span>
          </Link>
        )) : <p className="muted small">No analyses yet. Try a face scan or fridge scan.</p>}
      </div>
    </div>
  );
}

function Task({ t, done, onToggle }) {
  return (
    <div className={`task ${done ? 'done' : ''}`} onClick={() => onToggle(t.id, !done)} role="checkbox" aria-checked={done}>
      <span className="check">{done && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3"><path d="M5 12l5 5L20 7" /></svg>}</span>
      <span className="t small" style={{ fontWeight: 600 }}>{t.title}</span>
      {t.category && <span className="chip" style={{ marginLeft: 'auto' }}>{t.category}</span>}
    </div>
  );
}
