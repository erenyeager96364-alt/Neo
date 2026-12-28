import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Neo render error:', error, info);
    document.getElementById('neo-boot-splash')?.remove();
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex flex-col items-center justify-center bg-[#F0F5FC] dark:bg-[#0B1220] text-[#0F1B33] dark:text-[#EEF4FF] p-6 text-center">
          <img
            src="/assets/neo-mark-dark.png"
            alt="Neo"
            className="hidden dark:block w-16 h-16 mb-5 object-contain"
          />
          <img
            src="/assets/neo-mark-light.png"
            alt="Neo"
            className="block dark:hidden w-16 h-16 mb-5 object-contain"
          />
          <h1 className="font-editorial text-[26px] tracking-[-0.02em]">
            Something went wrong
          </h1>
          <p className="mt-2 max-w-sm text-[14px] text-[#4D658F] dark:text-[#89A9DC]">
            Neo hit an unexpected error while loading. Reload to try again.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 px-5 py-2.5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#3B82F6] dark:hover:bg-[#60A5FA] text-white text-[14px] font-medium transition-colors"
          >
            Reload Neo
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
