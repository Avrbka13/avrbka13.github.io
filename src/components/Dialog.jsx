import { useEffect, useRef } from "react";
import { AlertTriangle, Info, X } from "lucide-react";
import { dialogApi, useDialogState } from "../services/dialog.js";

// Themed alert / confirm modal. Rendered once at the App root; activates
// when something calls dialogApi.alert() or dialogApi.confirm().
export default function Dialog() {
  const { open, request } = useDialogState();
  const confirmRef = useRef(null);

  // Autofocus the primary action whenever the dialog opens.
  useEffect(() => {
    if (open) {
      const t = setTimeout(() => confirmRef.current?.focus(), 10);
      return () => clearTimeout(t);
    }
  }, [open]);

  // ESC dismisses (treated as cancel for confirm dialogs).
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        dialogApi.resolve(false);
      } else if (e.key === "Enter") {
        e.preventDefault();
        dialogApi.resolve(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open || !request) return null;

  const { kind, title, message, confirmLabel, cancelLabel, destructive } = request;
  const Icon = destructive ? AlertTriangle : Info;
  const iconBg = destructive ? "bg-red-500/15 text-red-400" : "bg-brand-blue/15 text-brand-blue";

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      {/* Backdrop */}
      <div
        aria-hidden
        onClick={() => dialogApi.resolve(false)}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
      />

      {/* Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-title"
        aria-describedby="dialog-message"
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-bg-panel shadow-2xl"
      >
        <button
          type="button"
          aria-label="Close"
          onClick={() => dialogApi.resolve(false)}
          className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-bg-card hover:text-slate-300"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-3 px-5 pt-5">
          <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg}`}>
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1 pt-1">
            <h2 id="dialog-title" className="text-base font-semibold text-white">
              {title}
            </h2>
            {message && (
              <p id="dialog-message" className="mt-1 text-sm text-slate-400">
                {message}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-line bg-bg-card/40 px-5 py-3">
          {kind === "confirm" && (
            <button
              type="button"
              onClick={() => dialogApi.resolve(false)}
              className="rounded-lg border border-line bg-bg-card px-3.5 py-1.5 text-sm font-medium text-slate-200 hover:bg-bg-input"
            >
              {cancelLabel}
            </button>
          )}
          <button
            ref={confirmRef}
            type="button"
            onClick={() => dialogApi.resolve(true)}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold text-white shadow transition ${
              destructive
                ? "bg-red-500 shadow-red-500/30 hover:bg-red-600"
                : "bg-brand-blue shadow-brand-blue/30 hover:bg-blue-500"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
