import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthProvider';
import { WELCOME_MESSAGE } from '../lib/validation';

export function ApplicationPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    document.title = 'Welcome';
  }, []);

  async function onLogout() {
    setPending(true);
    setError(null);
    try {
      await logout();
      navigate('/signin');
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : 'Could not log out.');
      setPending(false);
    }
  }

  return (
    <section className="app-shell">
      <header className="app-top">
        <p className="brand">Account</p>
        <button type="button" className="logout" onClick={onLogout} disabled={pending}>
          {pending ? 'Logging out…' : 'Logout'}
        </button>
      </header>
      <div className="app-card">
        <p className="eyebrow">{user?.name}</p>
        <h1>{WELCOME_MESSAGE}</h1>
        <p>Signed in as {user?.email}.</p>
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </section>
  );
}
