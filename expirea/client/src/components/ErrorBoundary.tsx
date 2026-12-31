import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './ui/Button';
import { Card } from './ui/Card';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI ErrorBoundary caught:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="container" style={{ paddingBlock: 'var(--space-10)' }}>
          <Card className="stack-md">
            <h1 className="section-title">Something went wrong</h1>
            <p className="muted">
              Expirea encountered an unexpected display error. Reloading usually resolves this.
            </p>
            <div>
              <Button onClick={() => window.location.reload()}>Reload page</Button>
            </div>
          </Card>
        </div>
      );
    }
    return this.props.children;
  }
}
