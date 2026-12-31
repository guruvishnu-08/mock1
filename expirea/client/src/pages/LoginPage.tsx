import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { en } from '../locales/en';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export default function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { login, register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
        notify('Signed in.', 'success');
      } else {
        await register(name.trim(), email.trim(), password);
        notify('Account created and signed in.', 'success');
      }
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ maxWidth: '460px', margin: '0 auto' }} className="stack-md">
      <div className="page-header" style={{ marginBottom: 0 }}>
        <h1 className="page-title">
          {mode === 'login' ? en.auth.loginTitle : en.auth.registerTitle}
        </h1>
        <p className="page-subtitle">{en.privacyNoticeShort}</p>
      </div>

      <Card className="stack-md">
        <div className="tabs-row" role="tablist" aria-label="Authentication mode">
          <Button
            role="tab"
            aria-selected={mode === 'login'}
            variant={mode === 'login' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            {en.auth.loginTab}
          </Button>
          <Button
            role="tab"
            aria-selected={mode === 'register'}
            variant={mode === 'register' ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            {en.auth.registerTab}
          </Button>
        </div>

        {error && (
          <div className="alert-danger" role="alert">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="stack-md">
          {mode === 'register' && (
            <Input
              label={en.auth.nameLabel}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />
          )}
          <Input
            label={en.auth.emailLabel}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
          <Input
            label={en.auth.passwordLabel}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            hint={mode === 'register' ? 'Use at least 8 characters.' : undefined}
            required
          />
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? en.auth.submitLogin
                : en.auth.submitRegister}
          </Button>
        </form>
      </Card>
    </div>
  );
}
