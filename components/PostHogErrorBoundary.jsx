import { Component } from "react";
import NextError from "next/error";
import posthog from "posthog-js";

// Next.js catches React render errors itself, so PostHog's exception autocapture never sees them. This reports them.
// Other uncaught errors and promise rejections are autocaptured (capture_exceptions in lib/posthog.js).
export default class PostHogErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    posthog.captureException(error);
  }

  // Try again after moving to another page.
  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) return <NextError statusCode={500} title="Something went wrong" />;
    return this.props.children;
  }
}
