'use client';
import { signIn } from 'next-auth/react';

export default function OAuth({ prov }) {
  const list = Object.values(prov).filter((p) => p.id !== 'credentials');
  if (!list.length) return null;
  return (
    <div className="stack">
      <div className="divider">or</div>
      {list.map((p) => (
        <button key={p.id} className="btn ghost block" onClick={() => signIn(p.id, { callbackUrl: '/' })}>
          {p.id === 'apple' ? '' : 'G'}&nbsp; Continue with {p.name}
        </button>
      ))}
    </div>
  );
}
