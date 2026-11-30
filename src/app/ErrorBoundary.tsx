import React from 'react';

interface ErrorBoundaryProps { children: React.ReactNode }
interface ErrorBoundaryState { error: Error | null }

/** Global error boundary: never leave a blank screen; show message + recover. */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState { return { error }; }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // eslint-disable-next-line no-console
    console.error('[DevPlot ErrorBoundary]', error, info.componentStack);
  }

  reset = () => this.setState({ error: null });
  reload = () => { this.setState({ error: null }); window.location.reload(); };

  render() {
    const { error } = this.state;
    if (error) {
      return (
        <div style={{ padding: 24, fontFamily: 'system-ui, sans-serif', background: '#0e0e10', color: '#e4e4e7', minHeight: '100vh' }}>
          <h1 style={{ fontSize: 18, marginBottom: 8 }}>Что-то пошло не так / Something went wrong</h1>
          <p style={{ fontSize: 13, color: '#a1a1aa', marginBottom: 16 }}>
            Приложение поймало ошибку, но не упало. Подробности в консоли (F12).
          </p>
          <pre style={{ background: '#141417', border: '1px solid #26262b', borderRadius: 6, padding: 12, fontSize: 12, whiteSpace: 'pre-wrap', maxWidth: 900, overflow: 'auto' }}>
            {error.message}{'\n'}{error.stack}
          </pre>
          <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
            <button onClick={this.reset} style={btn}>Попробовать снова / Retry</button>
            <button onClick={this.reload} style={btn}>Перезагрузить / Reload</button>
            <button onClick={() => { window.location.hash = ''; window.location.href = '/'; }} style={btn}>Назад / Home</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const btn: React.CSSProperties = { padding: '6px 12px', borderRadius: 5, border: '1px solid #34343a', background: '#1a1a1e', color: '#e4e4e7', cursor: 'pointer' };
