import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { StadiumBackdrop } from './StadiumBackdrop.jsx';
import { CricketBallSvg } from './CricketBallSvg.jsx';

export function AuthPanel({ user, onAuthSuccess, onLogout }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const shouldReduceMotion = useReducedMotion();

  if (user) {
    return (
      <section
        aria-label="Account"
        className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-medium text-white">{user.name}</p>
            <p className="text-xs text-slate-400">
              {user.email} • <span className="uppercase">{user.role}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
          >
            Log out
          </button>
        </div>
      </section>
    );
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const body = mode === 'login' ? { email, password } : { email, password, name };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Authentication failed');
        return;
      }

      onAuthSuccess(data);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-y-auto px-4 py-8">
      <StadiumBackdrop />

      <div className="relative z-10 mx-auto grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12">
        <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
          <CricketBallSvg size={88} />
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.2em] text-lime-400">
            Krikbuzz Live
          </p>
          <h1 className="font-display mt-2 text-3xl font-bold leading-tight text-white sm:text-5xl">
            Step into the world of Cricket
          </h1>
          <p className="mt-3 max-w-md text-sm text-slate-300">
            Every Ball. Every Moment. Every Fan.
          </p>
        </div>

        <section
          aria-label="Authentication"
          className="w-full max-w-md justify-self-center rounded-2xl border border-emerald-400/20 bg-[#071124]/75 p-6 shadow-2xl backdrop-blur-xl lg:col-span-6 lg:justify-self-end"
        >
          <div className="mb-4 grid grid-cols-2 gap-2 rounded-xl bg-[#050b18]/80 p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 ${
                mode === 'login'
                  ? 'bg-lime-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`rounded-lg py-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 ${
                mode === 'signup'
                  ? 'bg-lime-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Create Account
            </button>
          </div>

          <AnimatePresence mode="wait">
            <motion.form
              key={mode}
              onSubmit={handleSubmit}
              initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
              animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
              className="space-y-3"
            >
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1 block text-xs text-slate-300">
                    Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#050b18]/90 px-3 py-2.5 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1 block text-xs text-slate-300">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-[#050b18]/90 px-3 py-2.5 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1 block text-xs text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#050b18]/90 px-3 py-2.5 pr-14 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-lime-300 hover:text-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-confirm" className="mb-1 block text-xs text-slate-300">
                    Confirm password
                  </label>
                  <input
                    id="auth-confirm"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-[#050b18]/90 px-3 py-2.5 text-sm text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="text-xs font-medium text-amber-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-lime-400 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-50"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Login'
                    : 'Create Account'}
              </button>
            </motion.form>
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
