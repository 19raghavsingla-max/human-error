import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Link } from 'react-router';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Render boundary caught error:', error.message, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto flex min-h-[60vh] max-w-[var(--container-max)] flex-col items-start justify-center px-5 py-20 sm:px-8">
          <p className="font-ui text-xs tracking-[0.2em] uppercase text-[var(--accent-brass)]">
            Display Interrupted
          </p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl font-normal text-[var(--text-heading)]">
            Something failed to render.
          </h1>
          <p className="mt-4 max-w-[52ch] font-reading text-lg leading-relaxed text-[var(--text-secondary)]">
            Your reading preferences and local progress remain untouched on this device. Return to
            the opening page or try reloading this view.
          </p>
          <div className="mt-8 flex flex-wrap gap-5">
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex min-h-[46px] items-center rounded-[var(--radius-sm)] bg-[var(--he-ivory-200)] px-6 font-ui text-xs font-medium tracking-[0.14em] uppercase text-[var(--he-obsidian-950)] hover:bg-[var(--he-ivory-100)] press-subtle"
            >
              Try again
            </button>
            <Link
              to="/"
              onClick={this.handleReset}
              className="inline-flex min-h-[46px] items-center font-ui text-xs tracking-[0.14em] uppercase text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors"
            >
              Return home
            </Link>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
