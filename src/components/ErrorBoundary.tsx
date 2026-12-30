import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = 'Something quiet went wrong while opening this page.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error?.toLowerCase().includes('quota')) {
        message = 'Our letter archive reached its daily usage limit. Please try again tomorrow.';
      }
    } catch {
      if (error.message && !error.message.includes('Firestore Error')) {
        message = error.message;
      }
    }
    return { hasError: true, message };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application error boundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FDF2F4] flex items-center justify-center px-6 py-16">
          <div className="max-w-md w-full bg-[#FFF7F9] border border-[#F2C9D6] rounded-sm p-10 text-center">
            <p className="text-xs uppercase tracking-[0.2em] text-[#9E6678] mb-4">
              Dear 2026 by Rieke
            </p>
            <h1 className="font-serif text-3xl text-[#4A2230] mb-4">
              A gentle pause
            </h1>
            <p className="text-sm leading-relaxed text-[#7E4A5B] mb-8">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-sm font-medium bg-[#C95B7E] text-white rounded-sm hover:bg-[#AE4768] transition-colors"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
