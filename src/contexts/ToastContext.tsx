import React, { createContext, useContext, useState, useCallback } from 'react';
import { Check, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastItem {
  id: string;
  title: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType, title?: string) => void;
  success: (message: string, title?: string) => void;
  error: (message: string, title?: string) => void;
  info: (message: string, title?: string) => void;
  warning: (message: string, title?: string) => void;
}

const DEFAULT_TITLES: Record<ToastType, string> = {
  success: 'Success',
  error: 'Error',
  info: 'Info',
  warning: 'Warning',
};

const TOAST_STYLES: Record<
  ToastType,
  { border: string; badgeBg: string }
> = {
  success: {
    border: 'border-l-[#22c55e]',
    badgeBg: 'bg-[#22c55e]',
  },
  error: {
    border: 'border-l-[#f43f5e]',
    badgeBg: 'bg-[#f43f5e]',
  },
  info: {
    border: 'border-l-[#3b82f6]',
    badgeBg: 'bg-[#3b82f6]',
  },
  warning: {
    border: 'border-l-[#f59e0b]',
    badgeBg: 'bg-[#f59e0b]',
  },
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', title?: string) => {
      const id = Math.random().toString(36).substring(2, 9);
      const resolvedTitle = title || DEFAULT_TITLES[type];
      setToasts((prev) => [...prev, { id, title: resolvedTitle, message, type }]);

      setTimeout(() => {
        removeToast(id);
      }, 3500);
    },
    [removeToast]
  );

  const success = useCallback(
    (msg: string, title?: string) => showToast(msg, 'success', title),
    [showToast]
  );
  const error = useCallback(
    (msg: string, title?: string) => showToast(msg, 'error', title),
    [showToast]
  );
  const info = useCallback(
    (msg: string, title?: string) => showToast(msg, 'info', title),
    [showToast]
  );
  const warning = useCallback(
    (msg: string, title?: string) => showToast(msg, 'warning', title),
    [showToast]
  );

  return (
    <ToastContext.Provider value={{ showToast, success, error, info, warning }}>
      {children}
      {/* Toast Notification Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full px-4 pointer-events-none">
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type];
          return (
            <div
              key={toast.id}
              role="status"
              aria-live="polite"
              className={`pointer-events-auto relative flex items-center gap-3.5 bg-white border border-slate-100 border-l-4 ${style.border} rounded-lg px-4 py-3.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)] transition-all duration-300 animate-slide-up`}
            >
              {/* Solid Circular Status Icon */}
              <div
                className={`w-7 h-7 rounded-full ${style.badgeBg} text-white flex items-center justify-center shrink-0`}
              >
                {toast.type === 'success' && <Check className="w-4 h-4 stroke-[3]" />}
                {toast.type === 'error' && <X className="w-4 h-4 stroke-[3]" />}
                {toast.type === 'info' && (
                  <span className="text-sm font-bold leading-none font-serif">i</span>
                )}
                {toast.type === 'warning' && (
                  <span className="text-sm font-extrabold leading-none">!</span>
                )}
              </div>

              {/* Title + Message */}
              <div className="flex-1 min-w-0 pr-5">
                <p className="text-[15px] font-semibold text-slate-800 leading-tight">
                  {toast.title}
                </p>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug break-words">
                  {toast.message}
                </p>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Close notification"
                className="absolute top-2.5 right-2.5 text-slate-400 hover:text-slate-600 p-1 rounded transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
