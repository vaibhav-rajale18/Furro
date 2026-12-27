import { Component } from "react";
import { PawPrint } from "lucide-react";

export default class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="wrap py-20">
        <section
          role="alert"
          className="panel max-w-xl mx-auto p-8 text-center space-y-5"
        >
          <span className="tile tone0 mx-auto">
            <PawPrint />
          </span>
          <h2>We couldn’t display this page</h2>
          <p>Reload to try again, or return to the PlawPlus home page.</p>
          <div className="flex gap-5 flex-wrap items-center justify-center">
            <button className="btn" onClick={() => window.location.reload()}>
              Reload page
            </button>
            <a className="accent" href="/">
              Go home
            </a>
          </div>
        </section>
      </main>
    );
  }
}
