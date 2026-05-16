import { useEffect, useRef, useState } from "react";
import { MapPin, Compass, Gauge, BatteryFull, RefreshCw } from "lucide-react";
import { useDroneStore, droneApi } from "../services/droneStore.js";
import { useSettings } from "../services/settings.js";
import { normToLatLng } from "../lib/geo.js";
import { formatSpeed } from "../lib/format.js";

export default function TelemetryPanel() {
  // The store ticks at 10 Hz so the simulation stays smooth, but the user
  // can throttle the *display* refresh in Settings. We hold a ref to the
  // latest state and copy it into a snapshot at the configured interval.
  const live = useDroneStore();
  const { refreshRateHz, units } = useSettings();
  const liveRef = useRef(live);

  // Keep the ref in sync inside an effect so the render itself stays pure.
  useEffect(() => {
    liveRef.current = live;
  });

  const [snapshot, setSnapshot] = useState(live);

  useEffect(() => {
    const ms = 1000 / Math.max(1, refreshRateHz);
    const id = setInterval(() => setSnapshot(liveRef.current), ms);
    return () => clearInterval(id);
  }, [refreshRateHz]);

  const { position, heading, speed, battery } = snapshot;
  const { lat, lng } = normToLatLng(position);

  return (
    <section className="rounded-xl border border-line bg-bg-panel p-4">
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
          Telemetry
        </h2>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          Live · {refreshRateHz} Hz
        </span>
      </header>

      <div className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Metric icon={MapPin} label="Latitude" value={lat.toFixed(6)} />
        <Metric icon={MapPin} label="Longitude" value={lng.toFixed(6)} />
        <Metric icon={Compass} label="Heading" value={`${Math.round(heading)}°`} />
        <Metric icon={Gauge} label="Speed" value={formatSpeed(speed, units)} />
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-xs text-slate-400">
            <BatteryFull className="h-3.5 w-3.5" /> Battery
          </span>
          <span
            className={`text-sm font-semibold tabular-nums ${
              battery > 50
                ? "text-emerald-400"
                : battery > 15
                  ? "text-amber-400"
                  : "text-red-400"
            }`}
          >
            {Math.round(battery)}%
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-input">
          <div
            className={`h-full rounded-full transition-[width] duration-500 ${
              battery > 50
                ? "bg-emerald-400"
                : battery > 15
                  ? "bg-amber-400"
                  : "bg-red-500"
            }`}
            style={{ width: `${Math.max(0, Math.min(100, battery))}%` }}
          />
        </div>
        {battery < 15 && (
          <button
            type="button"
            onClick={() => droneApi.recharge()}
            className="mt-2 inline-flex items-center gap-1.5 text-xs text-amber-300 hover:text-amber-200"
          >
            <RefreshCw className="h-3 w-3" /> Recharge battery
          </button>
        )}
      </div>
    </section>
  );
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div>
      <div className="mb-0.5 inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-slate-500">
        <Icon className="h-3 w-3" /> {label}
      </div>
      <div className="font-mono text-base font-semibold text-white tabular-nums">{value}</div>
    </div>
  );
}
