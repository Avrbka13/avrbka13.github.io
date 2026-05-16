// Mocked mission log. In production this would be a paginated REST query
// against the mission history service.

import { currentUser } from "./user.js";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const now = Date.now();

export const missions = [
  {
    id: "MSN-20260513-014",
    type: "Detection Sweep",
    typeKey: "detection",
    pilot: currentUser.name,
    startedAt: now - 3 * HOUR,
    durationMin: 27,
    distanceKm: 4.8,
    payloadsDropped: 0,
    detections: 6,
    inspections: 0,
    status: "completed",
    site: "Patuxent River — Sector C",
    notes: "Routine chemical / radiation sweep. No anomalies above threshold.",
  },
  {
    id: "MSN-20260512-009",
    type: "Payload Drop",
    typeKey: "control",
    pilot: currentUser.name,
    startedAt: now - 1 * DAY - 1 * HOUR,
    durationMin: 14,
    distanceKm: 1.7,
    payloadsDropped: 2,
    detections: 0,
    inspections: 0,
    status: "completed",
    site: "Test Range A-3",
    notes: "Both payloads released on programmed waypoints.",
  },
  {
    id: "MSN-20260511-022",
    type: "Conductor Inspection",
    typeKey: "utility",
    pilot: currentUser.name,
    startedAt: now - 2 * DAY - 4 * HOUR,
    durationMin: 42,
    distanceKm: 3.1,
    payloadsDropped: 0,
    detections: 0,
    inspections: 18,
    status: "completed",
    site: "138 kV Line — Pole 142 to 187",
    notes: "Captured diameter & current/voltage at each suspension pole.",
  },
  {
    id: "MSN-20260510-005",
    type: "Detection Sweep",
    typeKey: "detection",
    pilot: currentUser.name,
    startedAt: now - 3 * DAY - 5 * HOUR,
    durationMin: 19,
    distanceKm: 2.4,
    payloadsDropped: 0,
    detections: 3,
    inspections: 0,
    status: "aborted",
    site: "Patuxent River — Sector B",
    notes: "Aborted at 19m due to low battery (recharge required).",
  },
  {
    id: "MSN-20260509-031",
    type: "Conductor Inspection",
    typeKey: "utility",
    pilot: currentUser.name,
    startedAt: now - 4 * DAY,
    durationMin: 55,
    distanceKm: 4.1,
    payloadsDropped: 0,
    detections: 0,
    inspections: 24,
    status: "completed",
    site: "138 kV Line — Pole 188 to 224",
    notes: "Full segment inspection. 1 anomaly flagged for follow-up.",
  },
  {
    id: "MSN-20260507-018",
    type: "Payload Drop",
    typeKey: "control",
    pilot: currentUser.name,
    startedAt: now - 6 * DAY - 2 * HOUR,
    durationMin: 22,
    distanceKm: 2.9,
    payloadsDropped: 4,
    detections: 0,
    inspections: 0,
    status: "completed",
    site: "Test Range A-1",
    notes: "Multi-payload deployment exercise.",
  },
];

export function getMissionStats() {
  const totalFlights = missions.length;
  const totalMinutes = missions.reduce((s, m) => s + m.durationMin, 0);
  const totalDistance = missions.reduce((s, m) => s + m.distanceKm, 0);
  const totalPayloads = missions.reduce((s, m) => s + m.payloadsDropped, 0);
  const totalDetections = missions.reduce((s, m) => s + m.detections, 0);
  const totalInspections = missions.reduce((s, m) => s + m.inspections, 0);
  return {
    totalFlights,
    totalMinutes,
    totalDistance: +totalDistance.toFixed(1),
    totalPayloads,
    totalDetections,
    totalInspections,
  };
}

export function formatRelative(ts) {
  const diff = Date.now() - ts;
  if (diff < HOUR) return `${Math.max(1, Math.round(diff / 60_000))}m ago`;
  if (diff < DAY) return `${Math.round(diff / HOUR)}h ago`;
  return `${Math.round(diff / DAY)}d ago`;
}
