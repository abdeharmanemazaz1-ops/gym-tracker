import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('AthleteTrack section crashed:', error, info);
  }

  reset = () => this.setState({ hasError: false, error: null });

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 p-8 text-center">
          <div className="text-4xl">⚠️</div>
          <h2 className="text-xl font-bold">Something went wrong</h2>
          <p className="max-w-sm text-sm text-white/50">
            {this.state.error?.message || 'This section hit an unexpected error.'}
          </p>
          <button type="button" onClick={this.reset} className="btn-primary">
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
