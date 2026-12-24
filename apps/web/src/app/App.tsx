import { Component, type ErrorInfo, type ReactNode } from "react";
import { RouterProvider } from "react-router-dom";
import { router } from "./router";

interface ApplicationErrorBoundaryProps {
  children: ReactNode;
}

interface ApplicationErrorBoundaryState {
  hasError: boolean;
}

class ApplicationErrorBoundary extends Component<
  ApplicationErrorBoundaryProps,
  ApplicationErrorBoundaryState
> {
  public override state: ApplicationErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ApplicationErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("MediaForge application error", {
      name: error.name,
      componentStack: info.componentStack,
    });
  }

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <main className="grid min-h-screen place-items-center bg-background px-4">
          <section
            className="w-full max-w-lg rounded-2xl border border-border bg-surface p-8"
            role="alert"
          >
            <h1 className="text-2xl font-bold">MediaForge AI is unavailable</h1>
            <p className="mt-3 text-muted">Refresh the page to try again.</p>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

export function App(): ReactNode {
  return (
    <ApplicationErrorBoundary>
      <RouterProvider router={router} />
    </ApplicationErrorBoundary>
  );
}
