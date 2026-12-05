'use client';
import { useEffect, useRef, useState } from 'react';
import { api, useFetch, ErrorNote, Header } from '@/components/ui';

const IDEAS = ['What haircut should I get?', 'What skincare routine should I follow?', 'What exercises can I do at home?', 'What should I buy at Walmart with $30?', 'How can I improve my daily routine?'];

export default function Chat() {
  const [msgs, , , setMsgs] = useFetch('/api/chat');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const end = useRef();
  useEffect(() => end.current?.scrollIntoView({ behavior: 'smooth' }), [msgs, busy]);

  const send = async (t = text) => {
    if (!t.trim() || busy) return;
    setText(''); setError(null); setBusy(true);
    setMsgs((m) => [...(m || []), { role: 'user', content: t }]);
    try {
      const { reply } = await api('/api/chat', { body: { message: t } });
      setMsgs((m) => [...m, { role: 'assistant', content: reply }]);
    } catch (e) { setError(e); setMsgs((m) => m.slice(0, -1)); setText(t); }
    setBusy(false);
  };
  const clear = async () => { if (confirm('Clear chat history?')) { await api('/api/chat', { method: 'DELETE' }); setMsgs([]); } };

  return (
    <div className="stack" style={{ paddingBottom: 70 }}>
      <Header title="AI Coach" sub="Ask anything about skin, hair, fitness or food." right={msgs?.length > 0 && <button className="btn ghost sm" onClick={clear}>Clear</button>} />
      {msgs && !msgs.length && <div className="chips">{IDEAS.map((q) => <button key={q} className="chip" style={{ border: 0, cursor: 'pointer' }} onClick={() => send(q)}>{q}</button>)}</div>}
      <div className="stack" style={{ gap: 8 }}>
        {msgs?.map((m, i) => <div key={i} className={`bubble ${m.role}`}>{m.content}</div>)}
        {busy && <div className="bubble assistant"><span className="muted">Thinking…</span></div>}
      </div>
      <ErrorNote error={error} />
      <div ref={end} />
      <form className="chatbar" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <div className="row"><input className="input" placeholder="Message your coach…" value={text} onChange={(e) => setText(e.target.value)} /><button className="btn accent" disabled={busy || !text.trim()}>Send</button></div>
      </form>
    </div>
  );
}
