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
  const pushAlerts = usePushAlerts(user);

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
    let ws = null;
    let reconnectTimer = null;
    let attempt = 0;
    let closedByUser = false;

    function openSocket() {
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
        reconnectTimer = setTimeout(openSocket, delay);
      };
    }

    async function init() {
      try {
        const res = await fetch('/api/matches');
        const data = await res.json();
        const m = data.matches?.[0];
        if (m) {
          setMatch(m);
          if (m.lastSeq > 0) {
            const since = Math.max(0, m.lastSeq - 260);
            const ballsRes = await fetch(`/api/matches/demo/balls?since=${since}`);
            const ballsData = await ballsRes.json();
            const currentBalls = (ballsData.balls || []).filter(
              (b) => b.cycle === m.currentCycle
            );
            if (currentBalls.length > 0) {
              setBalls(currentBalls);
              lastSeqRef.current = currentBalls[currentBalls.length - 1].seq;
            } else {
              lastSeqRef.current = m.lastSeq;
            }
          }
        }
      } catch {
        // Fall back to WebSocket replay.
      }
      openSocket();
    }

    init();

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

  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener('krikbuzz:auth-expired', onExpired);
    return () => window.removeEventListener('krikbuzz:auth-expired', onExpired);
  }, []);

  function handleLogout() {
    fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
    localStorage.removeItem('krikbuzz_token');
    localStorage.removeItem('krikbuzz_user');
    setUser(null);
  }

  const latestBall = balls.length > 0 ? balls[balls.length - 1] : null;
  const visibleSummary =
    summary && (!latestBall || summary.cycle === latestBall.cycle) ? summary : null;
  const predictions = usePredictions('demo', latestBall, wsLeaderboard);
  const chat = useChat('demo', wsChatMessage);
  const ask = useAsk('demo');

  if (!user) {
    return <AuthPanel user={null} onAuthSuccess={handleAuthSuccess} onLogout={handleLogout} />;
  }

  return (
    <div className="relative min-h-screen bg-[#070d1a] pb-20 text-slate-100 lg:pb-8">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[url('/bg.png')] bg-cover bg-center"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[#070d1a]/80"
      />
      {showIntro && <EntryTransition onComplete={() => setShowIntro(false)} />}
      <Scoreboard
        match={match}
        balls={balls}
        latestBall={latestBall}
        status={status}
        user={user}
        onLogout={handleLogout}
        pushAlerts={pushAlerts}
      />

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

      {/* Desktop tabs under header */}
      <nav
        aria-label="Desktop views"
        className="relative z-10 hidden border-b border-slate-800/80 bg-[#070d1a]/90 lg:block"
      >
        <div className="mx-auto flex max-w-[1100px] gap-2 px-4">
          {[
            { id: 'feed', label: 'Feed' },
            { id: 'predict', label: 'Predict' },
            { id: 'leaderboard', label: 'Leaderboard' },
            { id: 'ask', label: 'Ask' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-4 py-3 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 ${
                activeTab === tab.id
                  ? 'border-lime-400 text-lime-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      <motion.main
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
        animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: showIntro ? 0.2 : 0 }}
        className="relative z-10 mx-auto max-w-[1100px] px-4 py-5"
      >
        {(activeTab === 'feed' || activeTab === 'chat') && (
          <div className="lg:grid lg:grid-cols-[1fr_360px] lg:items-start lg:gap-6">
            <div className={`space-y-4 ${activeTab === 'chat' ? 'hidden lg:block' : 'block'}`}>
              <SummaryCard summary={visibleSummary} />
              <BallFeed
                balls={balls}
                loading={loading}
                error={error}
                onRetry={() => window.location.reload()}
              />
            </div>
            <div className={`${activeTab === 'chat' ? 'block' : 'hidden lg:block'} lg:sticky lg:top-36`}>
              <ChatPanel
                messages={chat.messages}
                error={chat.error}
                blocked={chat.blocked}
                blockedCount={chat.blockedCount}
                sending={chat.sending}
                onSend={chat.sendMessage}
                onClearBlocked={chat.clearBlocked}
              />
            </div>
          </div>
        )}

        {activeTab === 'predict' && (
          <div className="mx-auto max-w-xl space-y-4">
            <PredictionCard
              openOver={predictions.openOver}
              submitted={predictions.submitted}
              lastResult={predictions.lastResult}
              predictionState={predictions.predictionState}
              statusMessage={predictions.statusMessage}
              submitting={predictions.submitting}
              onSubmit={predictions.submitPrediction}
            />
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="mx-auto max-w-2xl">
            <Leaderboard leaderboard={predictions.leaderboard} currentUserName={user?.name} />
          </div>
        )}

        {activeTab === 'ask' && (
          <div className="mx-auto max-w-2xl space-y-4">
            <AskPanel
              answer={ask.answer}
              error={ask.error}
              asking={ask.asking}
              onAsk={ask.askQuestion}
            />
          </div>
        )}
      </motion.main>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-[#070d1a]/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {[
            { id: 'feed', label: 'Feed' },
            { id: 'predict', label: 'Predict' },
            { id: 'leaderboard', label: 'Ranks' },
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
