import { useEffect, useRef, useState } from 'react';

export function ChatPanel({ messages, error, sending, onSend }) {
  const [text, setText] = useState('');
  const listRef = useRef(null);
  const autoScrollRef = useRef(true);

  function handleScroll() {
    const el = listRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    autoScrollRef.current = distanceFromBottom < 40;
  }

  useEffect(() => {
    const el = listRef.current;
    if (el && autoScrollRef.current) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    const ok = await onSend(text.trim());
    if (ok) {
      setText('');
      autoScrollRef.current = true;
    }
  }

  return (
    <section
      aria-label="Match Chat"
      className="flex flex-col rounded-xl border border-slate-800/80 bg-slate-900/60 p-4"
    >
      <h3 className="mb-3 text-sm font-semibold text-white">Match Chat</h3>

      <ul
        ref={listRef}
        onScroll={handleScroll}
        className="mb-3 max-h-64 space-y-2 overflow-y-auto pr-1 text-sm"
      >
        {messages.length === 0 ? (
          <li className="text-xs text-slate-400">No messages yet. Start the banter!</li>
        ) : (
          messages.map((msg) => (
            <li
              key={msg.id || msg._id}
              className="rounded-lg bg-[#0b1324] px-3 py-2 text-xs text-slate-200"
            >
              <span className="font-semibold text-lime-400">{msg.name}: </span>
              <span>{msg.text}</span>
            </li>
          ))
        )}
      </ul>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="chat-input" className="sr-only">
          Chat message
        </label>
        <input
          id="chat-input"
          type="text"
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Say something..."
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#0b1324] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
        />
        <button
          type="submit"
          disabled={sending}
          className="shrink-0 rounded-lg bg-lime-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-50"
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>

      {error && (
        <p role="alert" className="mt-2 text-xs font-medium text-amber-300">
          {error}
        </p>
      )}
    </section>
  );
}
