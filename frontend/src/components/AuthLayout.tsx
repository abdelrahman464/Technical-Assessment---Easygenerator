import type { ReactNode } from 'react';

type FieldProps = {
  id: string;
  label: string;
  type: 'email' | 'text' | 'password';
  value: string;
  autoComplete: string;
  error?: string;
  hint?: string;
  onChange: (value: string) => void;
};

export function Field({ id, label, type, value, autoComplete, error, hint, onChange }: FieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        autoComplete={autoComplete}
        spellCheck={type === 'email' ? false : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(event) => onChange(event.target.value)}
      />
      {hint && !error ? (
        <p id={`${id}-hint`} className="hint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="field-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function AuthLayout({
  title,
  lede,
  children,
  footer,
}: {
  title: string;
  lede: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div>
          <p className="brand">Account</p>
          <p className="aside-title">A session, not a password in the browser.</p>
        </div>
        <p className="aside-copy">
          The form checks your email, name, and password. The API checks them again and stores only a hash.
        </p>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <h1>{title}</h1>
          <p className="lede">{lede}</p>
          {children}
          <p className="auth-switch">{footer}</p>
        </div>
      </main>
    </div>
  );
}
