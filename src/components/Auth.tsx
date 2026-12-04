
import { useState, type FormEvent } from 'react';
import { supabase } from '../lib/supabaseClient';

function Auth() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setErrorMessage('');
    setSuccessMessage('');
    setLoading(true);

    try {
      if (isSignUp) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });

        if (error) throw error;

        if (data.session) {
          setSuccessMessage('Your account has been created successfully.');
        } else {
          setSuccessMessage(
            'Account created! Please check your email and confirm your account before signing in.'
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsSignUp((previous) => !previous);
    setErrorMessage('');
    setSuccessMessage('');
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-cream px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-[#E9DED1] bg-white p-6 shadow-[0_4px_20px_rgba(63,48,37,0.06)] sm:p-9">

        <header className="mb-8 text-center">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-gold">
            Personal Finance Journal
          </p>

          <h1 className="font-display text-3xl font-semibold text-brown-dark sm:text-4xl">
            Monthly Expenses
          </h1>

          <p className="mt-3 text-sm text-muted">
            {isSignUp
              ? 'Create your personal account'
              : 'Welcome back to your finance journal'}
          </p>

          <div className="mx-auto mt-5 h-px w-20 bg-gold" />
        </header>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="email"
              className="mb-2 block text-sm font-medium text-brown-dark"
            >
              Email
            </label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="your@email.com"
              autoComplete="email"
              required
              className="w-full rounded-lg border border-[#E7DCCE] bg-white px-4 py-3 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-medium text-brown-dark"
            >
              Password
            </label>

            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete={isSignUp ? 'new-password' : 'current-password'}
              minLength={6}
              required
              className="w-full rounded-lg border border-[#E7DCCE] bg-white px-4 py-3 text-sm outline-none transition focus:border-gold focus:ring-2 focus:ring-gold/20"
            />

            {isSignUp && (
              <p className="mt-2 text-xs text-muted">
                Password must be at least 6 characters.
              </p>
            )}
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
            >
              {successMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-brown px-4 py-3 text-sm font-semibold text-white transition hover:bg-brown-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : isSignUp
                ? 'Create Account'
                : 'Sign In'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-muted">
            {isSignUp
              ? 'Already have an account?'
              : "Don't have an account?"}
          </p>

          <button
            type="button"
            onClick={switchMode}
            className="mt-2 text-sm font-semibold text-brown underline decoration-gold underline-offset-4 transition hover:text-gold"
          >
            {isSignUp ? 'Sign In' : 'Create an Account'}
          </button>
        </div>

      </div>
    </main>
  );
}

export default Auth;
