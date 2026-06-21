import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

/**
 * Top-level error boundary.
 *
 * React error boundaries can only be implemented as class components today
 * (there is no Hooks equivalent for getDerivedStateFromError / componentDidCatch),
 * so this intentionally stays a class component even though the rest of the
 * app is function components + hooks.
 *
 * Catches render/lifecycle errors in the component tree below it and shows a
 * recoverable fallback UI instead of an unstyled white screen, without
 * altering the appearance or behavior of the app when no error occurs.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    // Surface the error for debugging without crashing the rest of the app.
    // eslint-disable-next-line no-console
    console.error('TREDGE crashed:', error, errorInfo);
  }

  handleReload = () => {
    this.setState({ hasError: false, error: null });
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="min-h-screen flex items-center justify-center px-4 bg-background"
        >
          <div className="max-w-md w-full glass-card rounded-2xl border border-white/8 p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mx-auto mb-6">
              <AlertTriangle className="w-7 h-7 text-destructive" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-bold mb-2 text-foreground">
              Something went wrong
            </h1>
            <p className="text-muted-foreground text-sm mb-8">
              TREDGE hit an unexpected error. Your data is safe — try reloading to get back on track.
            </p>
            <button
              onClick={this.handleReload}
              className="inline-flex items-center justify-center gap-2 w-full h-12 rounded-lg bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors glow-green"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              Reload TREDGE
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
