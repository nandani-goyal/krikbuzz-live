import { useEffect, useState } from 'react';

export function useChat(matchId, wsChatMessage) {
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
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
      setError('Log in to send a chat message.');
      return false;
    }

    setSending(true);
    setError('');

    try {
      const res = await fetch(`/api/matches/${matchId}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (res.status === 422) {
          setError('Message blocked by moderation.');
        } else if (res.status === 429) {
          setError('Rate limit exceeded. Wait a few seconds before sending again.');
        } else {
          setError(data.error || 'Failed to send message.');
        }
        return false;
      }

      return true;
    } catch {
      setError('Network error sending message.');
      return false;
    } finally {
      setSending(false);
    }
  }

  return {
    messages,
    error,
    sending,
    sendMessage,
  };
}
