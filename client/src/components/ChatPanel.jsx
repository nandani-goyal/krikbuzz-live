import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function ChatPanel({
  messages,
  error,
  blocked,
  blockedCount,
  sending,
  onSend,
  onClearBlocked,
}) {
  const [text, setText] = useState('');
  const [hasUnread, setHasUnread] = useState(false);
  const listRef = useRef(null);
  const autoScrollRef = useRef(true);
  const shouldReduceMotion = useReducedMotion();

  function scrollToBottom() {
    const el = listRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    autoScrollRef.current = true;
    setHasUnread(false);
  }

  function handleScroll() {
    const el = listRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const atBottom = distanceFromBottom < 40;
    autoScrollRef.current = atBottom;
    if (atBottom) setHasUnread(false);
  }

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    if (autoScrollRef.current) {
      el.scrollTop = el.scrollHeight;
    } else if (messages.length > 0) {
      setHasUnread(true);
    }
  }, [messages]);

  useEffect(() => {
    if (!blocked || !onClearBlocked) return;
    const t = setTimeout(onClearBlocked, 3000);
    return () => clearTimeout(t);
  }, [blocked, blockedCount, onClearBlocked]);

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
      className="relative flex flex-col rounded-xl border border-slate-800/80 bg-[#0b1324]/95 p-4"
    >
      <h3 className="mb-3 text-sm font-semibold text-white">Match Chat</h3>

      <ul
        ref={listRef}
        onScroll={handleScroll}
        className="mb-3 max-h-80 space-y-2 overflow-y-auto pr-1 text-sm"
      >
        {messages.length === 0 ? (
          <li className="text-xs text-slate-400">No messages yet. Start the banter!</li>
        ) : (
          messages.map((msg) => (
            <li
              key={msg.id || msg._id}
              className="rounded-lg bg-slate-900/90 px-3 py-2 text-xs text-slate-200"
            >
              <span className="font-semibold text-lime-400">{msg.name}: </span>
              <span>{msg.text}</span>
            </li>
          ))
        )}
      </ul>

      {hasUnread && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="mb-2 self-center rounded-full border border-lime-400/50 bg-[#070d1a] px-3 py-1 text-xs font-semibold text-lime-400 shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
        >
          New messages ↓
        </button>
      )}

      {blocked && (
        <div
          role="alert"
          onClick={onClearBlocked}
          className="mb-2 flex cursor-pointer items-center gap-2.5"
        >
          <motion.img
            src="/refree.png"
            alt="Umpire"
            initial={shouldReduceMotion ? undefined : { scale: 0.8, y: 6 }}
            animate={shouldReduceMotion ? undefined : { scale: [1, 1.08, 1], y: [0, -4, 0] }}
            transition={{ duration: 0.35 }}
            className="h-14 w-14 shrink-0 object-contain"
          />
          <div className="relative flex flex-1 items-center justify-between gap-2 rounded-2xl border border-red-500/60 bg-red-950/90 px-3 py-2 shadow-[0_0_20px_rgba(239,68,68,0.35)]">
            <div>
              <p className="text-sm font-extrabold leading-tight text-white">No ball!</p>
              <p className="text-[11px] font-medium text-red-200">Keep it respectful.</p>
            </div>
            <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-red-400 text-[10px] font-bold text-red-200">
              <span>!?#*</span>
              <span className="absolute h-0.5 w-6 rotate-45 bg-red-400" />
            </div>
          </div>
        </div>
      )}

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
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#070d1a] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
        />
        <button
          type="submit"
          disabled={sending}
          className="shrink-0 rounded-lg bg-lime-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-50"
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>

      {error && !blocked && (
        <p role="alert" className="mt-2 text-xs font-medium text-amber-300">
          {error}
        </p>
      )}
    </section>
  );
}
