import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthProvider';

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  if (status !== 'ready') {
    return <p className="status-line">Checking your session…</p>;
  }
  if (!user) {
    return <Navigate to="/signin" replace />;
  }
  return children;
}

export function RequireGuest({ children }: { children: ReactNode }) {
  const { user, status } = useAuth();
  if (status !== 'ready') {
    return <p className="status-line">Checking your session…</p>;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }
  return children;
}
