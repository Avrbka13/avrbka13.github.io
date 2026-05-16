// User preferences. Persisted to localStorage so the prototype "remembers"
// settings between reloads, but with the same shape a real settings API
// would return.

import { useSyncExternalStore } from "react";

const KEY = "revrb-settings-v1";

const defaults = {
  units: "metric", // "metric" | "imperial"
  mapStyle: "dark", // "dark" | "light" | "satellite"
  notifications: {
    battery: true,
    detection: true,
    payload: true,
  },
  refreshRateHz: 10,
  voiceAlerts: false,
};

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      ...defaults,
      ...parsed,
      notifications: { ...defaults.notifications, ...(parsed.notifications || {}) },
    };
  } catch {
    return defaults;
  }
}

let state = load();
const listeners = new Set();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // no-op — prototype, never throws to the user
  }
}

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

export const settingsApi = {
  set(patch) {
    state = { ...state, ...patch };
    persist();
    emit();
  },
  setNotification(key, value) {
    state = {
      ...state,
      notifications: { ...state.notifications, [key]: value },
    };
    persist();
    emit();
  },
  reset() {
    state = defaults;
    persist();
    emit();
  },
};

export function useSettings() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

// Non-React accessor — used by the drone store and other non-component code
// that needs to consult settings without subscribing to React.
export function getSettings() {
  return state;
}
