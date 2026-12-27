import { useEffect, useState } from 'react';
import { apiFetch } from '../utils/apiFetch.js';

export function getClientOpenOver(latestBall) {
  if (!latestBall) {
    return { innings: 1, over: 1 };
  }
  if (latestBall.innings === 1 && latestBall.over >= 20) {
    return { innings: 2, over: 1 };
  }
  return {
    innings: latestBall.innings,
    over: latestBall.over + 1,
  };
}

export function usePredictions(matchId, latestBall, wsLeaderboard) {
  const [leaderboard, setLeaderboard] = useState([]);
  const [submitted, setSubmitted] = useState(null);
  const [lastResult, setLastResult] = useState(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openOver = getClientOpenOver(latestBall);
  const currentCycle = latestBall?.cycle;

  useEffect(() => {
    fetch(`/api/matches/${matchId}/leaderboard`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.leaderboard)) {
          setLeaderboard(data.leaderboard);
        }
      })
      .catch(() => {});
  }, [matchId]);

  useEffect(() => {
    if (Array.isArray(wsLeaderboard)) {
      setLeaderboard(wsLeaderboard);
    }
  }, [wsLeaderboard]);

  useEffect(() => {
    if (!submitted || !latestBall) return;

    if (currentCycle && submitted.cycle !== currentCycle) {
      setSubmitted(null);
      setLastResult(null);
      setStatusMessage('');
      return;
    }

    const overPassed =
      latestBall.innings > submitted.innings ||
      (latestBall.innings === submitted.innings && latestBall.over > submitted.over);

    if (overPassed) {
      if (submitted.settled) {
        setLastResult(submitted);
      }
      setSubmitted(null);
    }
  }, [latestBall, currentCycle, submitted]);

  async function submitPrediction(bucket) {
    const token = localStorage.getItem('krikbuzz_token');
    if (!token) {
      setStatusMessage('Log in to submit a prediction.');
      return;
    }

    setSubmitting(true);
    setStatusMessage('');

    try {
      const res = await apiFetch(`/api/matches/${matchId}/predictions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          innings: openOver.innings,
          over: openOver.over,
          bucket,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusMessage(data.error || 'Failed to submit prediction');
        return;
      }

      setSubmitted(data.prediction);
      setStatusMessage(`Predicted ${bucket} for Innings ${openOver.innings} Over ${openOver.over}`);
    } catch {
      setStatusMessage('Network error submitting prediction.');
    } finally {
      setSubmitting(false);
    }
  }

  let predictionState = 'open';
  if (submitted) {
    if (submitted.settled) {
      predictionState = 'result';
    } else if (
      latestBall &&
      (latestBall.innings > submitted.innings ||
        (latestBall.innings === submitted.innings && latestBall.over >= submitted.over))
    ) {
      predictionState = 'locked';
    }
  }

  return {
    openOver,
    submitted,
    lastResult,
    predictionState,
    statusMessage,
    submitting,
    leaderboard,
    submitPrediction,
  };
}
