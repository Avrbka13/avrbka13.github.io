// Promise-based dialog service. Replaces the browser's window.alert /
// window.confirm with themed modals rendered by <Dialog />.

import { useSyncExternalStore } from "react";

let state = { open: false, request: null };
const listeners = new Set();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getSnapshot() {
  return state;
}

function open(request) {
  return new Promise((resolve) => {
    state = {
      open: true,
      request: {
        ...request,
        resolve,
      },
    };
    emit();
  });
}

function close(result) {
  const r = state.request;
  state = { open: false, request: null };
  emit();
  if (r) r.resolve(result);
}

export const dialogApi = {
  // Info dialog — single OK button. Resolves true when dismissed.
  alert({ title = "Heads up", message, confirmLabel = "Got it" } = {}) {
    return open({ kind: "alert", title, message, confirmLabel });
  },
  // Confirmation dialog. Resolves true on confirm, false on cancel / ESC.
  // Set `destructive: true` to style the confirm button as a red action.
  confirm({
    title = "Are you sure?",
    message,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    destructive = false,
  } = {}) {
    return open({
      kind: "confirm",
      title,
      message,
      confirmLabel,
      cancelLabel,
      destructive,
    });
  },
  resolve(result) {
    close(result);
  },
};

export function useDialogState() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
