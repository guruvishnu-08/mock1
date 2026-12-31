import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { APP_DISCLAIMER, APP_NAME, type HealthResponse } from '@expirea/shared';

type ApiState =
  | { kind: 'loading' }
  | { kind: 'ready'; data: HealthResponse }
  | { kind: 'unavailable' };

export function HomePage() {
  const [apiState, setApiState] = useState<ApiState>({ kind: 'loading' });

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL ?? '/api';
    let cancelled = false;

    fetch(`${apiBase}/health`)
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`Health check failed: ${response.status}`);
        }
        return (await response.json()) as HealthResponse;
      })
      .then((data) => {
        if (!cancelled) {
          setApiState({ kind: 'ready', data });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setApiState({ kind: 'unavailable' });
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="card">
      <h2>Welcome to {APP_NAME}</h2>
      <p>
        Workspace scaffold is ready. Upcoming phases will add document-expiry guidance comparison,
        step-by-step checklists, personal expiry tracking, and decision logs.
      </p>
      <div className="status-row">
        <span>API status:</span>
        {apiState.kind === 'loading' && <span>Checking...</span>}
        {apiState.kind === 'ready' && (
          <span className="status-ok">
            Connected ({apiState.data.status}, {apiState.data.date})
          </span>
        )}
        {apiState.kind === 'unavailable' && <span className="status-error">Unavailable</span>}
      </div>
    </section>
  );
}

export function AppShell() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <h1 className="brand">{APP_NAME}</h1>
        </div>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="*" element={<HomePage />} />
        </Routes>
      </main>
      <footer className="app-footer">
        <div className="app-footer-inner">
          <div className="disclaimer-box" role="note">
            {APP_DISCLAIMER}
          </div>
        </div>
      </footer>
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  );
}
