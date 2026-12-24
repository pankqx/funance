import { Component, type ReactNode } from 'react';

type Props = { children: ReactNode; resetKey?: string };
type State = { failed: boolean };

/** Catches render errors so one broken page never blanks the whole app. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.failed) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="card" role="alert" style={{ maxWidth: 560, margin: '40px auto' }}>
        <h2>Something went wrong on this page</h2>
        <p className="muted">Your progress is safe. Reloading usually fixes it, especially right after Ticklore was updated.</p>
        <button className="btn primary" onClick={() => window.location.reload()}>Reload Ticklore</button>
      </div>
    );
  }
}
