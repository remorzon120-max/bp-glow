'use client';
import { useState } from 'react';
import { api, Loader, ErrorNote, Paywall, useFetch } from '@/components/ui';
import { STEPS, ProfileFields } from '@/components/ProfileFields';

export default function Onboarding() {
  const [me] = useFetch('/api/me');
  const [i, setI] = useState(0);
  const [p, setP] = useState({});
  const [phase, setPhase] = useState('form');
  const [error, setError] = useState(null);

  const finish = async () => {
    setPhase('saving');
    try {
      const u = await api('/api/me', { method: 'PUT', body: { profile: { ...me?.profile, ...p, onboarded: true } } });
      if (!u.premium) return setPhase('paywall');
      setPhase('plan');
      await api('/api/ai/plan', { body: {} });
      location.href = '/';
    } catch (e) { setError(e); setPhase('error'); }
  };

  if (phase === 'plan' || phase === 'saving') return <div className="auth"><Loader messages={['Reading your preferences…', 'Building your skincare steps…', 'Planning workouts & meals…', 'Creating your Glow-Up Plan…']} /></div>;
  if (phase === 'paywall') return (
    <div className="auth"><h1>Your profile is saved ✨</h1><p className="muted">Unlock Premium to generate your personalized Glow-Up Plan.</p>
      <Paywall /><a className="btn ghost block" href="/">Skip for now</a></div>
  );
  if (phase === 'error') return <div className="auth"><ErrorNote error={error} /><a className="btn ghost block" href="/">Go to home</a></div>;

  const step = STEPS[i];
  return (
    <div className="auth" style={{ justifyContent: 'flex-start' }}>
      <div className="progress"><i style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} /></div>
      <p className="muted small">Step {i + 1} of {STEPS.length}</p>
      <h1>{step.t}</h1>
      <div className="stack" key={i}><ProfileFields step={step} p={p} set={setP} /></div>
      <div className="row">
        {i > 0 && <button className="btn ghost" onClick={() => setI(i - 1)}>Back</button>}
        <button className="btn accent" style={{ flex: 1 }} onClick={() => (i < STEPS.length - 1 ? setI(i + 1) : finish())}>{i < STEPS.length - 1 ? 'Continue' : 'Create my plan'}</button>
      </div>
      <p className="tiny muted">You can change these anytime in Profile. Photos are always optional.</p>
    </div>
  );
}
