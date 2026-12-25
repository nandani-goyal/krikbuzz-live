import { useState } from 'react';

export function AskPanel({ answer, error, asking, onAsk }) {
  const [question, setQuestion] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    if (!question.trim()) return;
    await onAsk(question.trim());
  }

  return (
    <section aria-label="Ask Match AI">
      <h3>Ask Match AI</h3>
      <form onSubmit={handleSubmit}>
        <label htmlFor="ask-input">Question</label>
        <input
          id="ask-input"
          type="text"
          maxLength={300}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about score, top scorer, target..."
        />
        <button type="submit" disabled={asking}>
          {asking ? 'Asking...' : 'Ask'}
        </button>
      </form>
      {answer && <p>{answer}</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
