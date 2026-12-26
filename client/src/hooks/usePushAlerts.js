import { useEffect, useState } from 'react';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

export function usePushAlerts(user) {
  const supported =
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator &&
    'PushManager' in window;

  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const blocked =
    typeof Notification !== 'undefined' && Notification.permission === 'denied';

  useEffect(() => {
    if (!supported || !user) {
      setEnabled(false);
      return;
    }

    const token = localStorage.getItem('krikbuzz_token');
    if (!token) {
      setEnabled(false);
      return;
    }

    let cancelled = false;
    Promise.all([
      navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()),
      fetch('/api/push/status', {
        headers: { Authorization: `Bearer ${token}` },
      }).then((r) => (r.ok ? r.json() : { subscribed: false })),
    ])
      .then(([sub, status]) => {
        if (!cancelled) {
          setEnabled(Boolean(sub && status.subscribed));
        }
      })
      .catch(() => {
        if (!cancelled) setEnabled(false);
      });

    return () => {
      cancelled = true;
    };
  }, [supported, user?.id]);

  async function toggleAlerts() {
    if (!supported || busy) return;

    if (blocked) {
      setMessage('Notifications are blocked. Allow them in your browser settings.');
      return;
    }

    const token = localStorage.getItem('krikbuzz_token');
    if (!token) {
      setMessage('Log in to enable wicket alerts.');
      return;
    }

    setBusy(true);
    setMessage('');

    try {
      const reg = await navigator.serviceWorker.ready;

      if (enabled) {
        const sub = await reg.pushManager.getSubscription();
        if (sub) await sub.unsubscribe();
        const delRes = await fetch('/api/push/subscribe', {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!delRes.ok) {
          setMessage('Failed to turn off wicket alerts.');
          return;
        }
        setEnabled(false);
        setMessage('Wicket alerts turned off.');
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        setMessage('Notifications are blocked. Allow them in your browser settings.');
        return;
      }

      const keyRes = await fetch('/api/push/vapid-key');
      const { publicKey } = await keyRes.json();
      if (!publicKey) {
        setMessage('Push notifications are not configured on the server.');
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const res = await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(sub.toJSON()),
      });

      if (!res.ok) {
        setMessage('Failed to save push subscription.');
        return;
      }

      setEnabled(true);
      setMessage('Wicket alerts turned on.');
    } catch {
      setMessage('Could not update wicket alerts.');
    } finally {
      setBusy(false);
    }
  }

  return { supported, enabled, blocked, busy, message, toggleAlerts };
}
