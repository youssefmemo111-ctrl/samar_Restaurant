import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Unexpected application error.',
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F5] text-[#231914] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#F2EDE6] border border-[#E4DDD3] rounded-xl p-8 text-center space-y-4">
            <h2 className="text-xl font-semibold">حدث خطأ غير متوقع · Something went wrong</h2>
            <p className="text-sm text-[#5C4D44] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#231914] text-white text-sm font-medium hover:bg-[#9A5B25] transition-colors cursor-pointer"
            >
              إعادة تحميل الصفحة · Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
