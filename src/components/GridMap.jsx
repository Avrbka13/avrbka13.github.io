import { useRef } from "react";
import { Navigation, Zap } from "lucide-react";
import { useDroneStore, droneApi, getConductor } from "../services/droneStore.js";
import { normToLatLng } from "../lib/geo.js";
import MapBackground from "./MapBackground.jsx";

// Map-style overlay for the drone simulation.
//
// Everything is positioned with percentages (or SVG viewBox coords) inside
// a parent that fills the available space, so overlays never depend on a
// measured pixel size — they paint correctly on the first frame and stay
// correct as the layout reflows.
export default function GridMap({
  showWaypoints = false,
  showDroppedPins = false,
  showDetections = false,
  showInspections = false,
  showConductor = false,
  detectionFieldHint = false,
  onAddWaypointAt,
  children,
}) {
  const { position, heading, waypoints, droppedPins, detections, inspections } =
    useDroneStore();
  const conductor = getConductor();
  const containerRef = useRef(null);

  const handleMapClick = (e) => {
    if (!onAddWaypointAt) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    onAddWaypointAt({ x, y });
  };

  const { lat, lng } = normToLatLng(position);

  return (
    <div
      ref={containerRef}
      onClick={handleMapClick}
      className={`relative h-full w-full overflow-hidden bg-bg ${
        onAddWaypointAt ? "cursor-crosshair" : ""
      }`}
    >
      {/* Real aerial map as the backdrop. */}
      <div className="absolute inset-0">
        <MapBackground />
      </div>

      {/* Faint grid lines over the map. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 grid-bg opacity-40"
      />

      {/* Optional radial "field" hint for the detection sweep. */}
      {detectionFieldHint && (
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-1/2 h-[60%] w-[60%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-20 blur-3xl"
          style={{
            background:
              "radial-gradient(circle, rgba(239,68,68,0.7) 0%, rgba(168,85,247,0.5) 35%, transparent 70%)",
          }}
        />
      )}

      {/* Latitude / longitude readout. */}
      <div className="absolute left-3 top-3 z-10 font-mono text-[11px] leading-tight text-slate-400">
        <div>Lat: {lat.toFixed(6)}</div>
        <div>Lng: {lng.toFixed(6)}</div>
      </div>

      {/* Vector overlay (conductor, waypoint trail). Uses a normalised
          viewBox so it scales with the container automatically. */}
      <svg
        aria-hidden
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {showConductor && (
          <>
            <defs>
              <linearGradient id="conductor-grad" x1="0" x2="1">
                <stop offset="0%" stopColor="#facc15" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#f97316" stopOpacity="0.9" />
              </linearGradient>
            </defs>
            <line
              x1={conductor.a.x}
              y1={conductor.a.y}
              x2={conductor.b.x}
              y2={conductor.b.y}
              stroke="#facc15"
              strokeWidth="0.012"
              strokeLinecap="round"
              opacity="0.18"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={conductor.a.x}
              y1={conductor.a.y}
              x2={conductor.b.x}
              y2={conductor.b.y}
              stroke="url(#conductor-grad)"
              strokeWidth="3"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </>
        )}

        {showWaypoints && waypoints.length >= 2 && (
          <polyline
            points={waypoints.map((w) => `${w.x},${w.y}`).join(" ")}
            fill="none"
            stroke="#facc15"
            strokeWidth="1.5"
            strokeDasharray="6 6"
            opacity="0.7"
            vectorEffect="non-scaling-stroke"
          />
        )}
      </svg>

      {/* Conductor pole markers (rendered as divs so the labels stay upright). */}
      {showConductor && (
        <>
          <ConductorEndpoint pos={conductor.a} label="A" />
          <ConductorEndpoint pos={conductor.b} label="B" />
        </>
      )}

      {/* Waypoint markers. */}
      {showWaypoints &&
        waypoints.map((w, i) => {
          const isStart = i === 0;
          const isEnd = i === waypoints.length - 1;
          const color = isStart ? "bg-emerald-500" : isEnd ? "bg-amber-500" : "bg-amber-400";
          return (
            <div
              key={w.id}
              className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
              style={{ left: pct(w.x), top: pct(w.y) }}
              onClick={(e) => {
                e.stopPropagation();
                if (!isStart) droneApi.removeWaypoint(w.id);
              }}
              title={isStart ? "Start" : "Click to remove waypoint"}
            >
              <div
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold text-white shadow-md ring-2 ring-bg ${color}`}
              >
                {i + 1}
              </div>
            </div>
          );
        })}

      {/* Dropped payload pins. */}
      {showDroppedPins &&
        droppedPins.map((p) => (
          <div
            key={p.id}
            className="absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{ left: pct(p.x), top: pct(p.y) }}
            title={`Payload @ ${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`}
          >
            <PayloadPin />
          </div>
        ))}

      {/* Detection markers. */}
      {showDetections &&
        detections.map((d) => (
          <div
            key={d.id}
            className="absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{ left: pct(d.x), top: pct(d.y) }}
            title={detectionTitle(d)}
          >
            <DetectionPin type={d.type} strength={d.strength} seq={d.seq} />
          </div>
        ))}

      {/* Inspection capture markers. */}
      {showInspections &&
        inspections.map((m) => (
          <div
            key={m.id}
            className="absolute z-10 -translate-x-1/2 -translate-y-full"
            style={{ left: pct(m.x), top: pct(m.y) }}
            title={inspectionTitle(m)}
          >
            <InspectionPin type={m.type} />
          </div>
        ))}

      {/* The drone itself. */}
      <div
        className="absolute z-20 -translate-x-1/2 -translate-y-1/2 transition-[left,top] duration-100 ease-linear"
        style={{ left: pct(position.x), top: pct(position.y) }}
      >
        <div
          className="text-brand-blue drop-shadow-[0_0_8px_rgba(77,124,255,0.85)]"
          style={{ transform: `rotate(${heading}deg)` }}
        >
          <Navigation className="h-7 w-7" fill="currentColor" strokeWidth={1.2} />
        </div>
      </div>

      {children}
    </div>
  );
}

function pct(v) {
  return `${v * 100}%`;
}

function PayloadPin() {
  return (
    <div className="relative">
      <div className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 ring-2 ring-bg shadow-lg">
        <svg viewBox="0 0 24 24" className="h-3 w-3 text-white" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M3 7l9-4 9 4-9 4-9-4z" />
          <path d="M3 7v10l9 4 9-4V7" />
        </svg>
      </div>
      <span className="absolute left-1/2 top-full -translate-x-1/2 border-x-[5px] border-t-[7px] border-x-transparent border-t-red-500" />
    </div>
  );
}

function DetectionPin({ type, strength, seq }) {
  const color =
    type === "chemical"
      ? "bg-amber-400 text-black"
      : type === "radiation"
        ? "bg-red-500 text-white"
        : "bg-purple-500 text-white";
  const px = 22 + Math.round(strength * 18);
  return (
    <div className="relative">
      <div
        className={`relative flex items-center justify-center rounded-full font-bold ring-2 ring-bg shadow-lg ${color}`}
        style={{ width: px, height: px, fontSize: Math.max(11, px / 2.4) }}
      >
        {seq}
        {strength > 0.6 && <span className="pulse-ring" style={{ color: "currentColor" }} />}
      </div>
      <span className="absolute left-1/2 top-full -translate-x-1/2 border-x-[5px] border-t-[7px] border-x-transparent border-t-current" />
    </div>
  );
}

function detectionTitle(d) {
  if (d.type === "electronic") {
    return `Electronic ${d.value.mhz} MHz @ ${d.value.dbm} dBm`;
  }
  return `${d.type} ${d.value} ${d.unit}`;
}

function inspectionTitle(m) {
  if (m.type === "power") {
    return `Power ${m.value.voltage} kV / ${m.value.current} A`;
  }
  return `Diameter ${m.value} ${m.unit}`;
}

function ConductorEndpoint({ pos, label }) {
  return (
    <div
      className="absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: pct(pos.x), top: pct(pos.y) }}
      title={`Pole ${label}`}
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500 text-xs font-bold text-bg ring-2 ring-bg shadow-md">
        {label}
      </span>
    </div>
  );
}

function InspectionPin({ type }) {
  const color =
    type === "diameter" ? "bg-sky-400 text-bg" : "bg-emerald-400 text-bg";
  return (
    <div className="relative">
      <div
        className={`relative flex h-6 w-6 items-center justify-center rounded-full font-bold ring-2 ring-bg shadow-lg ${color}`}
      >
        <Zap className="h-3 w-3" />
      </div>
      <span className="absolute left-1/2 top-full -translate-x-1/2 border-x-[5px] border-t-[7px] border-x-transparent border-t-current" />
    </div>
  );
}
