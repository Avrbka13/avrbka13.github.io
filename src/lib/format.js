// Unit-aware formatters. Take the user's `units` preference ("metric" /
// "imperial") and render values in the appropriate unit.

const M_PER_S_TO_MPH = 2.236936;
const KM_TO_MI = 0.621371;

export function formatSpeed(mPerS, units) {
  if (mPerS == null) return "—";
  if (units === "imperial") {
    return `${(mPerS * M_PER_S_TO_MPH).toFixed(1)} mph`;
  }
  return `${mPerS.toFixed(1)} m/s`;
}

export function formatDistanceKm(km, units) {
  if (km == null) return "—";
  if (units === "imperial") {
    return `${(km * KM_TO_MI).toFixed(1)} mi`;
  }
  return `${km.toFixed(1)} km`;
}

// "1h 23m" — duration is unit-independent.
export function formatMinutes(min) {
  if (min == null) return "—";
  if (min < 60) return `${min}m`;
  return `${Math.floor(min / 60)}h ${min % 60}m`;
}
