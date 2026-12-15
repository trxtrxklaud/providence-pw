import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface KidsErrorBoundaryProps {
  children: React.ReactNode;
}

interface KidsErrorBoundaryState {
  hasError: boolean;
}

export class KidsErrorBoundary extends React.Component<
  KidsErrorBoundaryProps,
  KidsErrorBoundaryState
> {
  constructor(props: KidsErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): KidsErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('KidsErrorBoundary caught:', error.message);
  }

  handleRetry = (): void => {
    this.setState({ hasError: false });
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div
          className="min-h-[50vh] flex items-center justify-center p-6"
          dir="rtl"
          style={{ fontFamily: "'IBM Plex Sans Arabic', sans-serif" }}
        >
          <div className="max-w-md w-full bg-white dark:bg-slate-800 rounded-3xl p-6 border border-red-200 dark:border-red-900 shadow-sm text-center space-y-4">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
            <div className="space-y-1.5">
              <h2 className="text-base font-black text-slate-900 dark:text-white">
                تعذر تحميل هذه الصفحة حالياً
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                قد يكون الاتصال بالإنترنت مقطوعاً أو حدث خطأ مؤقت أثناء تحميل مكونات الصفحة. أعد المحاولة بعد التحقق من الاتصال.
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleRetry}
              className="min-h-[44px] px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2"
            >
              <RefreshCw className="w-4 h-4" />
              إعادة المحاولة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
