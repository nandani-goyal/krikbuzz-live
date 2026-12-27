import { useEffect, useState } from 'react';
import { apiFetch } from '../utils/apiFetch.js';

export function useChat(matchId, wsChatMessage) {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);
  const [blockedCount, setBlockedCount] = useState(0);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    fetch(`/api/matches/${matchId}/chat`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.messages)) {
          setMessages(data.messages);
        }
      })
      .catch(() => {});
  }, [matchId]);

  useEffect(() => {
    if (!wsChatMessage) return;
    setMessages((prev) => {
      if (prev.some((m) => m.id === wsChatMessage.id)) return prev;
      return [...prev, wsChatMessage].slice(-50);
    });
  }, [wsChatMessage]);

  async function sendMessage(text) {
    const token = localStorage.getItem('krikbuzz_token');
    if (!token) {
      setBlocked(false);
      setError('Log in to send a chat message.');
      return false;
    }

    setSending(true);
    setError('');
    setBlocked(false);

    try {
      const res = await apiFetch(`/api/matches/${matchId}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 422) {
          setBlocked(true);
          setBlockedCount((c) => c + 1);
          setError('No ball! Keep it respectful.');
        } else if (res.status === 429) {
          setBlocked(false);
          setError('Rate limit exceeded. Wait a few seconds before sending again.');
        } else {
          setBlocked(false);
          setError(data.error || 'Failed to send message.');
        }
        return false;
      }

      return true;
    } catch {
      setBlocked(false);
      setError('Network error sending message.');
      return false;
    } finally {
      setSending(false);
    }
  }

  return {
    messages,
    error,
    blocked,
    blockedCount,
    sending,
    sendMessage,
    clearBlocked: () => {
      setBlocked(false);
      setError('');
    },
  };
}
