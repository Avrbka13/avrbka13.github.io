// Mock drone backend.
//
// Everything that would normally live behind a websocket / REST API is
// emulated here as a small in-memory store with a tick loop. Components
// subscribe with useDroneStore(); the store advances the drone position
// on each tick based on the current `mission` (random walk, waypoint
// patrol, or grid sweep) and the current control mode.

import { useEffect, useSyncExternalStore } from "react";
import {
  BASE_LAT,
  BASE_LNG,
  clamp01,
  fieldStrength,
  headingDegrees,
  normToLatLng,
} from "../lib/geo.js";
import { getSettings } from "./settings.js";

const TICK_MS = 100;

const initialState = {
  // Drone telemetry
  position: { x: 0.5, y: 0.78 },
  heading: 0,
  speed: 0,
  battery: 87,
  connected: true,
  controlMode: "autonomous", // "autonomous" | "manual"

  // Mission state. Pages set this when they mount so the simulator
  // knows what kind of movement to produce.
  mission: "idle", // "idle" | "random" | "waypoints" | "grid"

  // Waypoints (control interface)
  waypoints: [
    { id: 1, x: 0.32, y: 0.72 },
    { id: 2, x: 0.52, y: 0.52 },
    { id: 3, x: 0.72, y: 0.32 },
  ],
  activeWaypointIndex: 0,

  // Payload state (control interface)
  loadedPayloads: 2,
  droppedPins: [], // { id, x, y, lat, lng, releasedAt }

  // Detection state (detection tool page)
  activeDetector: null, // "chemical" | "radiation" | "electronic" | null
  detections: [], // { id, type, x, y, lat, lng, value, unit, recordedAt }

  // Utility inspection state
  activeInspector: null, // "diameter" | "power" | null
  inspections: [], // { id, type, x, y, lat, lng, value, unit, recordedAt }
  // Latest live readings — driven by the simulator while the inspector is on.
  liveInspection: { diameter: null, power: null },

  // Toast notifications
  notifications: [], // { id, kind, message }
};

let state = initialState;
const listeners = new Set();
let tickHandle = null;
let lastDetectionDropAt = 0;
let manualThrust = { dx: 0, dy: 0 };
let nextId = 1000;

function uid() {
  nextId += 1;
  return nextId;
}

function notify() {
  listeners.forEach((fn) => fn());
}

function setState(patch) {
  state = typeof patch === "function" ? patch(state) : { ...state, ...patch };
  notify();
}

function pushNotification(kind, message, ttl = 3200) {
  const id = uid();
  setState((s) => ({
    ...s,
    notifications: [...s.notifications, { id, kind, message }],
  }));
  setTimeout(() => {
    setState((s) => ({
      ...s,
      notifications: s.notifications.filter((n) => n.id !== id),
    }));
  }, ttl);
}

// Category-aware wrapper around pushNotification. Channels respect
// user-controlled toggles in Settings, and critical alerts speak aloud
// when voice alerts are on.
function pushAlert(kind, message, { channel = "info", spoken = false } = {}) {
  const settings = getSettings();
  if (channel !== "info" && settings.notifications?.[channel] === false) return;
  pushNotification(kind, message);
  if (spoken && settings.voiceAlerts && typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      const u = new SpeechSynthesisUtterance(message);
      u.rate = 1.05;
      u.pitch = 1;
      window.speechSynthesis.speak(u);
    } catch {
      // Voice alerts are best-effort; never let TTS failure break flight.
    }
  }
}

// ---- Mission logic -----------------------------------------------------

function advanceRandom(prev) {
  // Smooth random walk: bias slightly toward the centre, wander otherwise.
  const wanderX = (Math.random() - 0.5) * 0.012;
  const wanderY = (Math.random() - 0.5) * 0.012;
  const biasX = (0.5 - prev.position.x) * 0.004;
  const biasY = (0.5 - prev.position.y) * 0.004;
  const dx = wanderX + biasX;
  const dy = wanderY + biasY;
  return {
    x: clamp01(prev.position.x + dx),
    y: clamp01(prev.position.y + dy),
    dx,
    dy,
  };
}

function advanceWaypoints(prev) {
  if (!prev.waypoints.length) {
    return { x: prev.position.x, y: prev.position.y, dx: 0, dy: 0 };
  }
  const target = prev.waypoints[prev.activeWaypointIndex % prev.waypoints.length];
  const dx = target.x - prev.position.x;
  const dy = target.y - prev.position.y;
  const dist = Math.hypot(dx, dy);
  const step = 0.006;
  if (dist < step) {
    // Reached waypoint — advance to next.
    setTimeout(() => {
      setState((s) => ({
        ...s,
        activeWaypointIndex: (s.activeWaypointIndex + 1) % Math.max(s.waypoints.length, 1),
      }));
    }, 0);
    return { x: target.x, y: target.y, dx, dy };
  }
  const ux = dx / dist;
  const uy = dy / dist;
  return {
    x: clamp01(prev.position.x + ux * step),
    y: clamp01(prev.position.y + uy * step),
    dx: ux * step,
    dy: uy * step,
  };
}

// Lawn-mower / boustrophedon sweep. We track the active row and direction
// in module-level state so movement is deterministic and never gets stuck
// at an edge while recomputing the row from y.
const GRID = {
  rows: 6,
  top: 0.1,
  bottom: 0.92,
  left: 0.1,
  right: 0.9,
  step: 0.012, // ~5x the original — sweeps the whole grid in ~30s
};

let gridState = {
  initialized: false,
  row: 0,
  direction: 1, // 1 = right, -1 = left
  phase: "align", // "align" | "traverse"
};

function rowYFor(rowIndex) {
  const span = GRID.bottom - GRID.top;
  return GRID.top + (rowIndex / Math.max(1, GRID.rows - 1)) * span;
}

function advanceGrid(prev) {
  // Initialise the sweep at the top row the first time we tick into
  // grid mode. We pick the row whose y is closest to the current drone
  // position so the first leg isn't a long vertical journey.
  if (!gridState.initialized) {
    let bestRow = 0;
    let bestDist = Infinity;
    for (let r = 0; r < GRID.rows; r += 1) {
      const d = Math.abs(rowYFor(r) - prev.position.y);
      if (d < bestDist) {
        bestDist = d;
        bestRow = r;
      }
    }
    gridState = {
      initialized: true,
      row: bestRow,
      direction: bestRow % 2 === 0 ? 1 : -1,
      phase: "align",
    };
  }

  const { row, direction, phase } = gridState;
  const targetY = rowYFor(row);
  let { x, y } = prev.position;
  const step = GRID.step;

  if (phase === "align") {
    // Move toward the row's Y. If we're already there, switch to traverse.
    const diff = targetY - y;
    if (Math.abs(diff) <= step) {
      gridState = { ...gridState, phase: "traverse" };
      return { x, y: targetY, dx: 0, dy: diff };
    }
    const dy = Math.sign(diff) * step;
    return { x, y: clamp01(y + dy), dx: 0, dy };
  }

  // Traverse phase — move along X in the current direction.
  const nextX = x + direction * step;
  if (direction > 0 && nextX >= GRID.right) {
    gridState = {
      initialized: true,
      row: (row + 1) % GRID.rows,
      direction: -1,
      phase: "align",
    };
    return { x: GRID.right, y: targetY, dx: GRID.right - x, dy: 0 };
  }
  if (direction < 0 && nextX <= GRID.left) {
    gridState = {
      initialized: true,
      row: (row + 1) % GRID.rows,
      direction: 1,
      phase: "align",
    };
    return { x: GRID.left, y: targetY, dx: GRID.left - x, dy: 0 };
  }
  return { x: clamp01(nextX), y: targetY, dx: direction * step, dy: 0 };
}

function resetGridState() {
  gridState = { initialized: false, row: 0, direction: 1, phase: "align" };
}

// Patrol back and forth along the virtual conductor.
let conductorT = 0;
let conductorDir = 1;
function advanceConductor(prev) {
  const { a, b } = CONDUCTOR;
  const step = 0.004;
  conductorT += conductorDir * step;
  if (conductorT >= 1) {
    conductorT = 1;
    conductorDir = -1;
  } else if (conductorT <= 0) {
    conductorT = 0;
    conductorDir = 1;
  }
  const x = a.x + (b.x - a.x) * conductorT;
  const y = a.y + (b.y - a.y) * conductorT;
  return { x, y, dx: x - prev.position.x, dy: y - prev.position.y };
}

function advanceManual(prev) {
  const { dx, dy } = manualThrust;
  if (dx === 0 && dy === 0) {
    return { x: prev.position.x, y: prev.position.y, dx: 0, dy: 0 };
  }
  const speed = 0.008;
  return {
    x: clamp01(prev.position.x + dx * speed),
    y: clamp01(prev.position.y + dy * speed),
    dx: dx * speed,
    dy: dy * speed,
  };
}

function tick() {
  const prev = state;

  // Battery slowly drains while flying.
  const batteryDrain = prev.connected ? 0.01 : 0;
  const nextBattery = Math.max(0, prev.battery - batteryDrain);

  // Pick the right movement model.
  let step;
  if (prev.controlMode === "manual") {
    step = advanceManual(prev);
  } else if (prev.mission === "waypoints") {
    step = advanceWaypoints(prev);
  } else if (prev.mission === "grid") {
    step = advanceGrid(prev);
  } else if (prev.mission === "conductor") {
    step = advanceConductor(prev);
  } else if (prev.mission === "random") {
    step = advanceRandom(prev);
  } else {
    step = { x: prev.position.x, y: prev.position.y, dx: 0, dy: 0 };
  }

  const moved = Math.hypot(step.dx, step.dy);
  const heading = moved > 0.0005 ? headingDegrees(step.dx, step.dy) : prev.heading;
  // Speed in normalized units per tick → translate to a friendly m/s number.
  // (Pure cosmetic — keeps the displayed value in 0..2 m/s range.)
  const speed = +(moved * 200).toFixed(2);

  setState({
    position: { x: step.x, y: step.y },
    heading,
    speed,
    battery: nextBattery,
  });

  // Detection auto-drop while a detector is active (every ~2.5s).
  if (state.activeDetector && Date.now() - lastDetectionDropAt > 2500) {
    lastDetectionDropAt = Date.now();
    recordDetection(state.activeDetector);
  }

  // Utility inspection live readouts — refreshed every tick when an
  // inspector is active so the side panel feels alive.
  if (state.activeInspector) {
    updateLiveInspection();
  }

  // Battery warnings.
  if (nextBattery > 0 && nextBattery < 15 && prev.battery >= 15) {
    pushAlert("warning", "Battery critical — return to base soon.", {
      channel: "battery",
      spoken: true,
    });
  }
}

function ensureLoop() {
  if (tickHandle == null) {
    tickHandle = setInterval(tick, TICK_MS);
  }
}

ensureLoop();

// ---- Public actions ---------------------------------------------------

export const droneApi = {
  setMission(mission) {
    if (mission !== "grid") resetGridState();
    setState({ mission });
  },
  setControlMode(mode, { silent = false } = {}) {
    if (mode !== "manual" && mode !== "autonomous") return;
    if (state.controlMode === mode) return;
    setState({ controlMode: mode });
    if (!silent) pushNotification("info", `Switched to ${mode} mode.`);
  },
  setManualThrust(dx, dy) {
    manualThrust = { dx, dy };
  },
  addWaypoint(at) {
    setState((s) => {
      if (s.waypoints.length >= 12) {
        pushNotification("warning", "Maximum of 12 waypoints reached.");
        return s;
      }
      const id = uid();
      const wp = at
        ? { id, x: clamp01(at.x), y: clamp01(at.y) }
        : {
            // Default: drop the new waypoint near the current drone position.
            id,
            x: clamp01(s.position.x + (Math.random() - 0.5) * 0.18),
            y: clamp01(s.position.y + (Math.random() - 0.5) * 0.18),
          };
      return { ...s, waypoints: [...s.waypoints, wp] };
    });
  },
  removeWaypoint(id) {
    setState((s) => ({
      ...s,
      waypoints: s.waypoints.filter((w) => w.id !== id),
      activeWaypointIndex: 0,
    }));
  },
  releasePayload() {
    const s = state;
    if (s.loadedPayloads <= 0) {
      pushNotification("error", "No payloads loaded.");
      return false;
    }
    const id = uid();
    const { lat, lng } = normToLatLng(s.position);
    const pin = {
      id,
      x: s.position.x,
      y: s.position.y,
      lat,
      lng,
      releasedAt: Date.now(),
    };
    setState((cur) => ({
      ...cur,
      loadedPayloads: cur.loadedPayloads - 1,
      droppedPins: [...cur.droppedPins, pin],
    }));
    pushAlert("success", `Payload released at ${lat.toFixed(5)}, ${lng.toFixed(5)}.`, {
      channel: "payload",
    });
    return true;
  },
  reloadPayloads(n = 2) {
    setState((s) => ({ ...s, loadedPayloads: n, droppedPins: [] }));
  },
  setActiveDetector(detector) {
    // Toggling the same detector off, or selecting a new one.
    const prevActive = state.activeDetector;
    setState((s) => ({ ...s, activeDetector: s.activeDetector === detector ? null : detector }));
    if (state.activeDetector) {
      lastDetectionDropAt = Date.now() - 1500; // first drop after ~1s for snappier feel
      pushNotification("info", `${labelFor(state.activeDetector)} sweep started.`);
    } else if (prevActive) {
      pushNotification("info", "Detection sweep stopped.");
    }
  },
  clearDetection(id) {
    setState((s) => ({ ...s, detections: s.detections.filter((d) => d.id !== id) }));
  },
  setActiveInspector(inspector) {
    const prevActive = state.activeInspector;
    setState((s) => ({
      ...s,
      activeInspector: s.activeInspector === inspector ? null : inspector,
    }));
    if (state.activeInspector) {
      pushNotification("info", `${inspectorLabel(state.activeInspector)} live feed started.`);
    } else if (prevActive) {
      pushNotification("info", "Live inspection feed stopped.");
      setState((s) => ({
        ...s,
        liveInspection: { diameter: null, power: null },
      }));
    }
  },
  captureInspection(type) {
    return recordInspection(type);
  },
  clearInspection(id) {
    setState((s) => ({ ...s, inspections: s.inspections.filter((d) => d.id !== id) }));
  },
  clearAll() {
    detectionSeq = 0;
    setState((s) => ({ ...s, detections: [], droppedPins: [] }));
  },
  recharge() {
    setState({ battery: 100 });
    pushNotification("success", "Battery recharged to 100%.");
  },
  setConnected(connected) {
    setState({ connected });
  },
  reset() {
    setState(() => ({ ...initialState }));
  },
};

function labelFor(detector) {
  if (detector === "chemical") return "Chemical";
  if (detector === "radiation") return "Radiation";
  if (detector === "electronic") return "Electronic field";
  return "Detection";
}

function inspectorLabel(inspector) {
  if (inspector === "diameter") return "Conductor diameter";
  if (inspector === "power") return "Current & voltage";
  return "Inspection";
}

// ---- Utility inspection -----------------------------------------------

// A virtual overhead conductor running diagonally across the operating
// area. Live readings get stronger / more stable the closer the drone is
// to the line. Reading values are realistic for an HV distribution line.
const CONDUCTOR = {
  a: { x: 0.12, y: 0.78 },
  b: { x: 0.86, y: 0.18 },
};

function distanceToConductor({ x, y }) {
  const { a, b } = CONDUCTOR;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(x - a.x, y - a.y);
  let t = ((x - a.x) * dx + (y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const px = a.x + t * dx;
  const py = a.y + t * dy;
  return Math.hypot(x - px, y - py);
}

// SNR-like quality: 1.0 right on the line, drops off rapidly with distance.
export function conductorProximity(position) {
  const d = distanceToConductor(position);
  return Math.max(0, 1 - d / 0.18);
}

export function getConductor() {
  return CONDUCTOR;
}

function updateLiveInspection() {
  const proximity = conductorProximity(state.position);
  // Tiny per-tick jitter so the numbers look like a real telemetry feed.
  const jitter = (range) => (Math.random() - 0.5) * range;

  // Realistic distribution-class HV line: diameter ~30mm, 138 kV, ~450 A.
  const diameter = +(28 + proximity * 4 + jitter(0.4)).toFixed(2); // mm
  const voltage = +(138 + proximity * 2 + jitter(0.6)).toFixed(2); // kV
  const current = +(420 + proximity * 60 + jitter(8)).toFixed(1); // A

  setState((s) => ({
    ...s,
    liveInspection: {
      diameter: { value: diameter, unit: "mm", quality: proximity },
      power: { voltage, current, unit: "kV/A", quality: proximity },
    },
  }));
}

function recordInspection(type) {
  const s = state;
  const live = s.liveInspection?.[type];
  if (!live || live.quality < 0.15) {
    pushNotification("warning", "Signal too weak — move closer to the conductor.");
    return false;
  }
  const { lat, lng } = normToLatLng(s.position);
  const inspection = {
    id: uid(),
    type,
    x: s.position.x,
    y: s.position.y,
    lat,
    lng,
    value: type === "diameter" ? live.value : { voltage: live.voltage, current: live.current },
    unit: live.unit,
    quality: live.quality,
    recordedAt: Date.now(),
  };
  setState((cur) => ({ ...cur, inspections: [inspection, ...cur.inspections].slice(0, 50) }));
  pushNotification(
    "success",
    type === "diameter"
      ? `Diameter captured: ${live.value} mm`
      : `Power captured: ${live.voltage} kV / ${live.current} A`
  );
  return true;
}

let detectionSeq = 0;

function recordDetection(type) {
  const s = state;
  const strength = fieldStrength(s.position);
  detectionSeq += 1;
  // Each detector reports a different physical quantity.
  let value, unit;
  if (type === "chemical") {
    value = +(strength * 100 + Math.random() * 4).toFixed(2);
    unit = "ppm";
  } else if (type === "radiation") {
    value = +(strength * 45 + Math.random() * 3).toFixed(2);
    unit = "ppm";
  } else if (type === "electronic") {
    // Carrier MHz and dBm — dBm is *less negative* near the source.
    const mhz = +(300 + Math.random() * 200).toFixed(2);
    const dbm = +(-90 + strength * 50 + Math.random() * 2).toFixed(1);
    value = { mhz, dbm };
    unit = "MHz/dBm";
  }
  const { lat, lng } = normToLatLng(s.position);
  const det = {
    id: uid(),
    seq: detectionSeq,
    type,
    x: s.position.x,
    y: s.position.y,
    lat,
    lng,
    value,
    unit,
    strength,
    recordedAt: Date.now(),
  };
  setState((cur) => ({ ...cur, detections: [det, ...cur.detections].slice(0, 50) }));

  // Strong-signal detections trigger an alert (gated by the user's
  // notification settings; spoken if voice alerts are on).
  if (strength > 0.7) {
    pushAlert("warning", `Strong ${labelFor(type).toLowerCase()} signal — detection #${detectionSeq}.`, {
      channel: "detection",
      spoken: true,
    });
  }
}

// ---- React bindings ---------------------------------------------------

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

export function useDroneStore() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

// Convenience hook used by pages to declare which mission profile they
// want the simulator to run while they're mounted.
export function useMission(mission) {
  useEffect(() => {
    droneApi.setMission(mission);
    return () => droneApi.setMission("idle");
  }, [mission]);
}

export { BASE_LAT, BASE_LNG };
