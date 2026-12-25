import { useEffect, useRef, useState } from 'react';
import { Scoreboard } from './components/Scoreboard.jsx';
import { BallFeed } from './components/BallFeed.jsx';
import { AuthPanel } from './components/AuthPanel.jsx';
import { PredictionCard } from './components/PredictionCard.jsx';
import { Leaderboard } from './components/Leaderboard.jsx';
import { ChatPanel } from './components/ChatPanel.jsx';
import { AskPanel } from './components/AskPanel.jsx';
import { usePredictions } from './hooks/usePredictions.js';
import { useChat } from './hooks/useChat.js';
import { useAsk } from './hooks/useAsk.js';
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

  const lastSeqRef = useRef(0);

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
          } else if (msg.type === 'leaderboard' && Array.isArray(msg.leaderboard)) {
            setWsLeaderboard(msg.leaderboard);
          } else if (msg.type === 'chat' && msg.message) {
            setWsChatMessage(msg.message);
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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <h1 className="text-lg font-bold tracking-tight text-emerald-400">
            Krikbuzz Live
          </h1>
          <span className="text-xs text-slate-400">Match Centre</span>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-4 px-4 py-4">
        <Scoreboard match={match} latestBall={latestBall} status={status} />
        <PredictionCard
          openOver={predictions.openOver}
          submitted={predictions.submitted}
          predictionState={predictions.predictionState}
          statusMessage={predictions.statusMessage}
          submitting={predictions.submitting}
          onSubmit={predictions.submitPrediction}
        />
        <Leaderboard leaderboard={predictions.leaderboard} />
        <ChatPanel
          messages={chat.messages}
          error={chat.error}
          sending={chat.sending}
          onSend={chat.sendMessage}
        />
        <AskPanel
          answer={ask.answer}
          error={ask.error}
          asking={ask.asking}
          onAsk={ask.askQuestion}
        />
        <BallFeed balls={balls} loading={loading} error={error} />
        <AuthPanel user={user} onAuthSuccess={handleAuthSuccess} onLogout={handleLogout} />
      </main>
    </div>
  );
}
