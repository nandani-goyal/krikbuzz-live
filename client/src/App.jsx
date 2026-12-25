import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Scoreboard } from './components/Scoreboard.jsx';
import { BallFeed } from './components/BallFeed.jsx';
import { AuthPanel } from './components/AuthPanel.jsx';
import { PredictionCard } from './components/PredictionCard.jsx';
import { Leaderboard } from './components/Leaderboard.jsx';
import { ChatPanel } from './components/ChatPanel.jsx';
import { AskPanel } from './components/AskPanel.jsx';
import { SummaryCard } from './components/SummaryCard.jsx';
import { EntryTransition } from './components/EntryTransition.jsx';
import { usePredictions } from './hooks/usePredictions.js';
import { useChat } from './hooks/useChat.js';
import { useAsk } from './hooks/useAsk.js';
import { usePushAlerts } from './hooks/usePushAlerts.js';
import { mergeBall } from './utils/cricket.js';

function loadStoredUser() {
  try {
    const raw = localStorage.getItem('krikbuzz_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [match, setMatch] = useState(null);
  const [balls, setBalls] = useState([]);
  const [status, setStatus] = useState('connecting');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [user, setUser] = useState(loadStoredUser);
  const [wsLeaderboard, setWsLeaderboard] = useState(null);
  const [wsChatMessage, setWsChatMessage] = useState(null);
  const [summary, setSummary] = useState(null);
  const [activeTab, setActiveTab] = useState('feed');
  const [announcement, setAnnouncement] = useState('');
  const [showIntro, setShowIntro] = useState(false);
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [lastUpdatedAt, setLastUpdatedAt] = useState(() => {
    try {
      const cached = JSON.parse(localStorage.getItem('krikbuzz_offline_cache') || 'null');
      return cached?.updatedAt || null;
    } catch {
      return null;
    }
  });
  const shouldReduceMotion = useReducedMotion();
  const pushAlerts = usePushAlerts();

  const lastSeqRef = useRef(0);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    try {
      const cached = JSON.parse(localStorage.getItem('krikbuzz_offline_cache') || 'null');
      if (cached?.balls?.length && balls.length === 0) {
        setBalls(cached.balls);
        if (cached.match) setMatch(cached.match);
        setLoading(false);
      }
    } catch {
      // Ignore corrupt cache.
    }

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (balls.length === 0) return;
    const updatedAt = new Date().toLocaleTimeString();
    setLastUpdatedAt(updatedAt);
    try {
      localStorage.setItem(
        'krikbuzz_offline_cache',
        JSON.stringify({ match, balls: balls.slice(-30), updatedAt })
      );
    } catch {
      // Ignore storage quota errors.
    }
  }, [balls, match]);

  useEffect(() => {
    fetch('/api/matches')
      .then((res) => res.json())
      .then((data) => {
        if (data.matches?.length > 0) {
          setMatch(data.matches[0]);
        }
      })
      .catch(() => {
        // Match metadata is optional; WebSocket still streams balls.
      });
  }, []);

  useEffect(() => {
    let ws = null;
    let reconnectTimer = null;
    let attempt = 0;
    let closedByUser = false;

    function connect() {
      if (closedByUser) return;

      setStatus('connecting');
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?matchId=demo&since=${lastSeqRef.current}`;

      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        attempt = 0;
        setStatus('live');
        setLoading(false);
        setError('');
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'ball' && msg.ball) {
            if (msg.seq > lastSeqRef.current) {
              lastSeqRef.current = msg.seq;
            }
            setBalls((prev) => mergeBall(prev, msg.ball));
            if (msg.ball.wicket?.isWicket) {
              setAnnouncement(
                `Wicket! ${msg.ball.batter} out, ${msg.ball.totals.runs} for ${msg.ball.totals.wickets}`
              );
            } else if (msg.ball.runs === 4 || msg.ball.runs === 6) {
              setAnnouncement(
                `${msg.ball.runs} runs! ${msg.ball.batter}, score ${msg.ball.totals.runs} for ${msg.ball.totals.wickets}`
              );
            }
          } else if (msg.type === 'commentary' && typeof msg.ballSeq === 'number') {
            setBalls((prev) =>
              prev.map((b) => (b.seq === msg.ballSeq ? { ...b, commentary: msg.text } : b))
            );
          } else if (msg.type === 'leaderboard' && Array.isArray(msg.leaderboard)) {
            setWsLeaderboard(msg.leaderboard);
          } else if (msg.type === 'chat' && msg.message) {
            setWsChatMessage(msg.message);
          } else if (msg.type === 'summary' && msg.summary) {
            setSummary(msg.summary);
          }
        } catch {
          // Ignore malformed frames.
        }
      };

      ws.onerror = () => {
        setStatus('error');
        setError('Connection error. Reconnecting...');
      };

      ws.onclose = () => {
        if (closedByUser) return;
        setStatus('connecting');
        const delay = Math.min(1000 * 2 ** attempt, 15000);
        attempt += 1;
        reconnectTimer = setTimeout(connect, delay);
      };
    }

    connect();

    return () => {
      closedByUser = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) ws.close();
    };
  }, []);

  function handleAuthSuccess({ token, user: nextUser }) {
    localStorage.setItem('krikbuzz_token', token);
    localStorage.setItem('krikbuzz_user', JSON.stringify(nextUser));
    setUser(nextUser);
    setShowIntro(true);
  }

  function handleLogout() {
    localStorage.removeItem('krikbuzz_token');
    localStorage.removeItem('krikbuzz_user');
    setUser(null);
  }

  const latestBall = balls.length > 0 ? balls[balls.length - 1] : null;
  const predictions = usePredictions('demo', latestBall, wsLeaderboard);
  const chat = useChat('demo', wsChatMessage);
  const ask = useAsk('demo');

  if (!user) {
    return <AuthPanel user={null} onAuthSuccess={handleAuthSuccess} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen bg-[#070d1a] pb-20 text-slate-100 lg:pb-8">
      {showIntro && <EntryTransition onComplete={() => setShowIntro(false)} />}
      <Scoreboard match={match} balls={balls} latestBall={latestBall} status={status} />

      {isOffline && (
        <div
          role="status"
          className="mx-auto max-w-5xl px-4 pt-3 text-xs font-medium text-amber-300"
        >
          Offline, last updated at {lastUpdatedAt || 'earlier'}
        </div>
      )}

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <motion.main
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
        animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: showIntro ? 0.2 : 0 }}
        className="mx-auto grid max-w-5xl gap-6 px-4 py-4 lg:grid-cols-12"
      >
        <div className={`space-y-4 lg:col-span-7 ${activeTab === 'feed' ? 'block' : 'hidden lg:block'}`}>
          <SummaryCard summary={summary} />
          <BallFeed
            balls={balls}
            loading={loading}
            error={error}
            onRetry={() => window.location.reload()}
          />
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className={activeTab === 'predict' ? 'block' : 'hidden lg:block'}>
            <PredictionCard
              openOver={predictions.openOver}
              submitted={predictions.submitted}
              lastResult={predictions.lastResult}
              predictionState={predictions.predictionState}
              statusMessage={predictions.statusMessage}
              submitting={predictions.submitting}
              onSubmit={predictions.submitPrediction}
            />
            <Leaderboard leaderboard={predictions.leaderboard} currentUserName={user?.name} />
          </div>

          <div className={activeTab === 'chat' ? 'block' : 'hidden lg:block'}>
            <ChatPanel
              messages={chat.messages}
              error={chat.error}
              sending={chat.sending}
              onSend={chat.sendMessage}
            />
          </div>

          <div className={activeTab === 'ask' ? 'block' : 'hidden lg:block'}>
            <AskPanel
              answer={ask.answer}
              error={ask.error}
              asking={ask.asking}
              onAsk={ask.askQuestion}
            />
          </div>

          {pushAlerts.supported && (
            <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-200">Alert me on wickets</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pushAlerts.enabled}
                  disabled={pushAlerts.busy}
                  onClick={pushAlerts.toggleAlerts}
                  className={`rounded-full px-3 py-1 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 ${
                    pushAlerts.enabled
                      ? 'bg-lime-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {pushAlerts.enabled ? 'On' : 'Off'}
                </button>
              </div>
              {pushAlerts.message && (
                <p role="status" className="mt-2 text-xs text-amber-300">
                  {pushAlerts.message}
                </p>
              )}
            </div>
          )}

          <AuthPanel user={user} onAuthSuccess={handleAuthSuccess} onLogout={handleLogout} />
        </div>
      </motion.main>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-[#070d1a]/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4">
          {[
            { id: 'feed', label: 'Feed' },
            { id: 'predict', label: 'Predict' },
            { id: 'chat', label: 'Chat' },
            { id: 'ask', label: 'Ask' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`py-3 text-xs font-semibold tracking-wide ${
                activeTab === tab.id ? 'text-lime-400' : 'text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
