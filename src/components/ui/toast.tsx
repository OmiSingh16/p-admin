"use client";

import { createContext, useContext, useState, useCallback, JSX } from "react";
import { CheckCircle2, Info, XCircle, X } from "lucide-react";

type ToastKind = "success" | "info" | "error";

type Toast = {
  id: number;
  kind: ToastKind;
  message: string;
};

type ToastContextValue = {
  toast: {
    success: (message: string) => void;
    info: (message: string) => void;
    error: (message: string) => void;
  };
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx.toast;
}

const STYLES: Record<ToastKind, { bar: string; icon: JSX.Element }> = {
  success: {
    bar: "bg-success",
    icon: <CheckCircle2 size={18} className="text-success" />,
  },
  info: {
    bar: "bg-info",
    icon: <Info size={18} className="text-info" />,
  },
  error: {
    bar: "bg-error",
    icon: <XCircle size={18} className="text-error" />,
  },
};

const DURATION: Record<ToastKind, number> = {
  success: 4000,
  info: 5000,
  error: 0, // errors stay until closed
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (kind: ToastKind, message: string) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev.slice(-2), { id, kind, message }]); // max 3
      const dur = DURATION[kind];
      if (dur > 0) {
        setTimeout(() => dismiss(id), dur);
      }
    },
    [dismiss]
  );

  const value: ToastContextValue = {
    toast: {
      success: (m) => push("success", m),
      info: (m) => push("info", m),
      error: (m) => push("error", m),
    },
  };

  return (
    <ToastContext.Provider value={value}>
      {children}

      {/* Toast container — top right (desktop), top center (mobile) */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed z-[100] top-4 left-1/2 -translate-x-1/2 md:left-auto md:right-4 md:translate-x-0
                   flex flex-col gap-2 w-[calc(100%-32px)] md:w-[360px]"
      >
        {toasts.map((t) => {
          const s = STYLES[t.kind];
          return (
            <div
              key={t.id}
              className="relative bg-surface rounded-lg border border-border shadow-[0_8px_24px_rgba(16,35,31,0.12)]
                         flex items-start gap-3 p-3 pl-4 overflow-hidden animate-[slideIn_0.18s_ease-out]"
            >
              <span className={`absolute left-0 top-0 bottom-0 w-1 ${s.bar}`} />
              <div className="shrink-0 mt-0.5">{s.icon}</div>
              <p className="flex-1 text-[13px] text-text-primary leading-snug">{t.message}</p>
              <button
                onClick={() => dismiss(t.id)}
                className="p-0.5 rounded hover:bg-surface-muted text-text-muted shrink-0"
                aria-label="Close"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}