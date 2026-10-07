import { Component } from "react";

// The chart is lazy-loaded; if its chunk fails to download (network error, stale tab after a
// deploy) or it throws while rendering, show a message instead of unmounting the whole app.
export default class ChartErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.error(error);
  }

  render() {
    if (this.state.failed) {
      return (
        <p className="py-10 text-center text-slate-300">
          The spending chart couldn't be loaded. Reload the page to try again.
        </p>
      );
    }
    return this.props.children;
  }
}
