// Geometry helpers used by both the drone simulator and the UI map.
// We work in a normalized coordinate space (0..1, 0..1) where (0.5, 0.5)
// is the centre of the grid — both for drone movement and the
// strength-of-detection field.

// UMD UAS Test Site & Research Operations Center
// 44219 Airport Road, California, MD 20619
export const BASE_LAT = 38.3149;
export const BASE_LNG = -76.5494;

// 1 unit in normalized space ≈ ~0.0008 degrees lat/lng — keeps
// the displayed coords realistic without needing a real map.
export const LAT_SPAN = 0.0008;
export const LNG_SPAN = 0.0008;

export function normToLatLng({ x, y }) {
  const lat = BASE_LAT + (y - 0.5) * LAT_SPAN;
  const lng = BASE_LNG + (x - 0.5) * LNG_SPAN;
  return { lat, lng };
}

export function clamp01(v) {
  return Math.max(0.02, Math.min(0.98, v));
}

export function distanceToCenter({ x, y }) {
  const dx = x - 0.5;
  const dy = y - 0.5;
  return Math.sqrt(dx * dx + dy * dy);
}

// Strength is highest at the centre of the grid and falls off with
// distance. Returns a value in roughly [0, 1].
export function fieldStrength({ x, y }) {
  const d = distanceToCenter({ x, y });
  // Gaussian-ish falloff, normalised so center ≈ 1.0
  const s = Math.exp(-(d * d) / 0.05);
  return Math.max(0, Math.min(1, s));
}

export function headingDegrees(dx, dy) {
  // Returns 0..360 with 0 = north, 90 = east.
  const angle = Math.atan2(dx, -dy) * (180 / Math.PI);
  return (angle + 360) % 360;
}
