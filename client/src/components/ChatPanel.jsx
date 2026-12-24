import { useState } from 'react';

export function ChatPanel({ messages, error, sending, onSend }) {
  const [text, setText] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    const ok = await onSend(text.trim());
    if (ok) {
      setText('');
    }
  }

  return (
    <section aria-label="Match Chat">
      <h3>Match Chat</h3>

      <ul>
        {messages.map((msg) => (
          <li key={msg.id || msg._id}>
            <strong>{msg.name}:</strong> {msg.text}
          </li>
        ))}
      </ul>

      <form onSubmit={handleSubmit}>
        <label htmlFor="chat-input">Message</label>
        <input
          id="chat-input"
          type="text"
          maxLength={300}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Say something..."
        />
        <button type="submit" disabled={sending}>
          {sending ? 'Sending...' : 'Send'}
        </button>
      </form>

      {error && <p role="alert">{error}</p>}
    </section>
  );
}
