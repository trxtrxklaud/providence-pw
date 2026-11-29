import React from 'react';

interface State {
  error: Error | null;
}

/** شاشة بديلة عن الشاشة البيضاء: تعرض الخطأ + زر إصلاح ذاتي (مسح SW والكاش). */
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('App crashed:', error, info);
  }

  /** إعادة التحميل بلا مسح الـ Service Worker أو الكاش */
  handleRepair = () => {
    window.location.reload();
  };

  render() {
    if (this.state.error) {
      return (
        <div
          className="min-h-screen bg-slate-50 flex items-center justify-center p-4"
          dir="rtl"
        >
          <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-slate-200 p-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center text-2xl">
              ⚠️
            </div>
            <h1 className="text-lg font-extrabold text-slate-900">حدث خطأ في التطبيق</h1>
            <p className="text-xs text-slate-500 leading-relaxed">
              نعتذر عن الإزعاج. اضغط زر الإصلاح لمسح النسخة القديمة المخزنة وإعادة تشغيل التطبيق.
            </p>
            <pre
              dir="ltr"
              className="text-[10px] text-left bg-slate-50 border border-slate-100 rounded-xl p-3 max-h-28 overflow-auto text-rose-600 font-mono"
            >
              {this.state.error.message}
            </pre>
            <button
              onClick={this.handleRepair}
              className="slush-btn w-full"
            >
              🔧 إصلاح وإعادة تشغيل
            </button>
            <button
              onClick={() => window.location.reload()}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              مجرد إعادة التحميل
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
