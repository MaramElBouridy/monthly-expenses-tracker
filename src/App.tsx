
import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './lib/supabaseClient';
import Auth from './components/Auth';
import Dashboard from './pages/Dashboard';

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
      setLoading(false);
      setErrorMessage('');
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        setErrorMessage(error.message);
      }

      setSession(data.session);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setErrorMessage(error.message);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-cream">
        <p className="font-display text-lg text-brown">Loading...</p>
      </main>
    );
  }

  if (!session) {
    return (
      <>
        {errorMessage && (
          <p role="alert" className="p-3 text-center text-sm text-red-600">
            {errorMessage}
          </p>
        )}
        <Auth />
      </>
    );
  }

  return (
    <Dashboard
      userId={session.user.id}
      userEmail={session.user.email ?? ''}
      onSignOut={handleSignOut}
    />
  );
}

export default App;

