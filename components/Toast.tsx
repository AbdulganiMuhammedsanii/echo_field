"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

type ToastKind = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  detail?: string;
}

interface ToastContextValue {
  toast: (kind: ToastKind, title: string, detail?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const KIND_STYLES: Record<ToastKind, { dot: string; ring: string }> = {
  success: { dot: "bg-verify", ring: "border-verify/30" },
  error: { dot: "bg-record", ring: "border-record/30" },
  info: { dot: "bg-info", ring: "border-info/30" },
  warning: { dot: "bg-warn", ring: "border-warn/30" },
};

let nextId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((kind: ToastKind, title: string, detail?: string) => {
    const id = nextId++;
    setItems((prev) => [...prev.slice(-3), { id, kind, title, detail }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex flex-col items-center gap-2 px-4 pt-[calc(env(safe-area-inset-top)+12px)]"
        aria-live="polite"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border ${KIND_STYLES[t.kind].ring} bg-surface/95 px-4 py-3.5 shadow-pop backdrop-blur-md animate-fade-up`}
          >
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${KIND_STYLES[t.kind].dot}`} />
            <div className="min-w-0">
              <p className="text-sm font-semibold leading-snug">{t.title}</p>
              {t.detail && <p className="mt-0.5 text-xs text-muted leading-snug">{t.detail}</p>}
            </div>
            <button
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== t.id))}
              className="ml-auto -mr-1 rounded p-1 text-faint hover:text-text"
              aria-label="Dismiss"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                <path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
