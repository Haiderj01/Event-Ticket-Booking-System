import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';

import { apiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

/** Email/password sign-in; sends the user home once the session exists. */
export function LoginPage() {
  const { token, login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (token) {
    return <Navigate to="/" replace />;
  }

  const submit = async (submitEvent: FormEvent) => {
    submitEvent.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await login({ email: email.trim(), password });
    } catch (failure) {
      setError(apiErrorMessage(failure, 'Could not sign in. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/50';

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-12">
      <h1 className="text-3xl font-bold text-slate-100">Welcome back</h1>
      <p className="mt-1 text-sm text-slate-400">Sign in to book your next event.</p>

      <form onSubmit={submit} noValidate className="mt-6 space-y-4">
        <label className="block text-xs font-medium text-slate-400">
          Email
          <input
            type="email"
            autoComplete="email"
            className={inputClass}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
          />
        </label>

        <label className="block text-xs font-medium text-slate-400">
          Password
          <input
            type="password"
            autoComplete="current-password"
            className={inputClass}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
          />
        </label>

        {error ? (
          <p role="alert" className="text-sm text-rose-400">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-400 disabled:opacity-60"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-4 text-sm text-slate-400">
        New here?{' '}
        <Link to="/register" className="font-medium text-indigo-300 hover:text-indigo-200">
          Create one
        </Link>
      </p>
    </main>
  );
}
