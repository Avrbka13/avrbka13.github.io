import { Component } from "react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // In a real build this would ship to Sentry / our log pipeline.
    console.error("Unhandled UI error:", error, info);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="flex flex-1 items-center justify-center px-6 py-20">
        <div className="max-w-md rounded-xl border border-red-500/40 bg-red-500/10 p-6 text-center">
          <h1 className="text-2xl font-bold text-white">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-300">
            The control software hit an unexpected error. Telemetry has been preserved — reload to continue.
          </p>
          <pre className="mt-4 max-h-40 overflow-auto rounded bg-bg-card p-3 text-left text-xs text-red-300">
            {String(this.state.error?.message || this.state.error)}
          </pre>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
          >
            Reload prototype
          </button>
        </div>
      </main>
    );
  }
}
