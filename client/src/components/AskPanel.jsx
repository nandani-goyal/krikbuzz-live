import { useState } from 'react';

const SUGGESTED_QUESTIONS = [
  'What is the score?',
  'Who is the top scorer?',
  'What is the run rate?',
  'How many boundaries?',
];

export function AskPanel({ answer, error, asking, onAsk }) {
  const [question, setQuestion] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');

  const SpeechRecognition =
    typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!question.trim()) return;
    await onAsk(question.trim());
  }

  function handleVoiceAsk() {
    if (!SpeechRecognition || listening) return;
    setVoiceError('');

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setListening(true);
    recognition.onend = () => setListening(false);
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceError('Microphone permission denied.');
      } else {
        setVoiceError('Could not capture voice. Try again.');
      }
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setQuestion(transcript);
        onAsk(transcript);
      }
    };

    recognition.start();
  }

  function handleReadAloud() {
    if (!canSpeak || !answer) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(answer));
  }

  return (
    <section
      aria-label="Ask Match AI"
      className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4"
    >
      <h3 className="mb-2 text-sm font-semibold text-white">Ask Match AI</h3>

      <div className="mb-3 flex flex-wrap gap-1.5" aria-label="Suggested questions">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            disabled={asking}
            onClick={() => {
              setQuestion(q);
              onAsk(q);
            }}
            className="rounded-full border border-slate-700 bg-[#0b1324] px-2.5 py-1 text-xs text-slate-300 hover:border-lime-400/60 hover:text-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
          >
            {q}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="ask-input" className="sr-only">
          Ask a question
        </label>
        <input
          id="ask-input"
          type="text"
          maxLength={300}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about score, top scorer, target..."
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#0b1324] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
        />
        {SpeechRecognition && (
          <button
            type="button"
            onClick={handleVoiceAsk}
            disabled={asking || listening}
            aria-label={listening ? 'Listening' : 'Ask by voice'}
            className="shrink-0 rounded-lg border border-slate-700 bg-[#0b1324] px-3 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-50"
          >
            {listening ? 'Listening...' : 'Mic'}
          </button>
        )}
        <button
          type="submit"
          disabled={asking}
          className="shrink-0 rounded-lg bg-lime-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-50"
        >
          {asking ? 'Asking...' : 'Ask'}
        </button>
      </form>

      {answer && (
        <div className="mt-3 flex items-start justify-between gap-2 rounded-lg bg-[#0b1324] px-3 py-2 text-xs text-slate-200">
          <p>{answer}</p>
          {canSpeak && (
            <button
              type="button"
              onClick={handleReadAloud}
              className="shrink-0 rounded border border-slate-700 px-2 py-0.5 text-[11px] font-medium text-lime-400 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
            >
              Read aloud
            </button>
          )}
        </div>
      )}
      {(voiceError || error) && (
        <p role="alert" className="mt-2 text-xs font-medium text-amber-300">
          {voiceError || error}
        </p>
      )}
    </section>
  );
}
