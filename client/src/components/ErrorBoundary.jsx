import { Component } from "react";

/** Shows a message instead of a blank page when something inside breaks. */
class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) {
      return this.props.children;
    }
    return (
      <div className="page" role="alert">
        <h1>This page stopped working</h1>
        <p style={{ margin: "0.75rem 0 1.25rem" }}>
          It's our mistake, not yours. Loading it again usually helps.
        </p>
        <button type="button" className="btn btnPrimary" onClick={() => window.location.reload()}>
          Load it again
        </button>{" "}
        <a className="btn" href="/">
          Go to the homepage
        </a>
      </div>
    );
  }
}

export default ErrorBoundary;
