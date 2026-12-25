import { useState } from 'react';

export function useAsk(matchId) {
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [asking, setAsking] = useState(false);

  async function askQuestion(question) {
    const token = localStorage.getItem('krikbuzz_token');
    if (!token) {
      setError('Log in to ask a question.');
      return;
    }

    setAsking(true);
    setError('');

    try {
      const res = await fetch(`/api/matches/${matchId}/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to get answer.');
        return;
      }

      setAnswer(data.answer);
    } catch {
      setError('Network error.');
    } finally {
      setAsking(false);
    }
  }

  return { answer, error, asking, askQuestion };
}
