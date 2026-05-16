import { useEffect } from "react";
import { Ruler, Zap, X, Trash2, Camera, Signal } from "lucide-react";
import ToolLayout from "../components/ToolLayout.jsx";
import GridMap from "../components/GridMap.jsx";
import { droneApi, useDroneStore, useMission } from "../services/droneStore.js";

const INSPECTORS = [
  {
    key: "diameter",
    label: "Conductor Diameter",
    hint: "LiDAR cross-section measurement",
    icon: Ruler,
    color: "text-sky-400",
    activeRing: "ring-sky-400/60",
    bgActive: "bg-sky-400/10",
  },
  {
    key: "power",
    label: "Current & Voltage",
    hint: "Inductive field analysis",
    icon: Zap,
    color: "text-emerald-400",
    activeRing: "ring-emerald-400/60",
    bgActive: "bg-emerald-400/10",
  },
];

export default function Utility() {
  useMission("conductor");
  const { activeInspector, inspections, liveInspection, controlMode } = useDroneStore();

  useEffect(() => {
    if (controlMode !== "autonomous") {
      droneApi.setControlMode("autonomous", { silent: true });
    }
  }, [controlMode]);

  useEffect(
    () => () => {
      droneApi.setActiveInspector(null);
    },
    []
  );

  return (
    <ToolLayout
      title="Utility Inspection"
      map={<GridMap showConductor showInspections />}
    >
      <section className="rounded-xl border border-line bg-bg-panel p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
          Inspection Tools
        </h2>
        <div className="flex flex-col gap-2">
          {INSPECTORS.map((i) => (
            <InspectorButton
              key={i.key}
              config={i}
              active={activeInspector === i.key}
              onClick={() => droneApi.setActiveInspector(i.key)}
            />
          ))}
        </div>
      </section>

      {activeInspector === "diameter" && <DiameterPanel reading={liveInspection?.diameter} />}
      {activeInspector === "power" && <PowerPanel reading={liveInspection?.power} />}

      <section className="rounded-xl border border-line bg-bg-panel p-4">
        <header className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
            Captured Measurements
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 tabular-nums">{inspections.length} total</span>
            {inspections.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  inspections.forEach((m) => droneApi.clearInspection(m.id))
                }
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
        </header>

        {inspections.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No measurements captured. Start an inspector and press Capture.
          </p>
        ) : (
          <ul className="flex max-h-[440px] flex-col gap-2 overflow-y-auto pr-1">
            {inspections.map((m) => (
              <InspectionRow key={m.id} measurement={m} />
            ))}
          </ul>
        )}
      </section>
    </ToolLayout>
  );
}

function InspectorButton({ config, active, onClick }) {
  const Icon = config.icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition ${
        active
          ? `border-transparent ${config.bgActive} ring-2 ${config.activeRing}`
          : "border-line bg-bg-card hover:bg-bg-input"
      }`}
      aria-pressed={active}
    >
      <Icon className={`h-5 w-5 ${config.color}`} />
      <div className="flex-1">
        <div className="text-sm font-semibold text-white">{config.label}</div>
        <div className="text-xs text-slate-400">{config.hint}</div>
      </div>
      {active && (
        <span className="rounded-full bg-bg-input px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400">
          Active
        </span>
      )}
    </button>
  );
}

function DiameterPanel({ reading }) {
  const quality = reading?.quality ?? 0;
  const value = reading?.value != null ? reading.value.toFixed(2) : "—";
  return (
    <LivePanel
      title="Conductor Diameter — Live"
      icon={Ruler}
      iconColor="text-sky-400"
      quality={quality}
      sub="Cross-section · LiDAR median"
      onCapture={() => droneApi.captureInspection("diameter")}
    >
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-4xl font-bold tabular-nums text-sky-400">
          {value}
        </span>
        <span className="text-base font-medium text-slate-400">mm</span>
      </div>
    </LivePanel>
  );
}

function PowerPanel({ reading }) {
  const quality = reading?.quality ?? 0;
  const voltage = reading?.voltage != null ? reading.voltage.toFixed(2) : "—";
  const current = reading?.current != null ? reading.current.toFixed(1) : "—";
  return (
    <LivePanel
      title="Current & Voltage — Live"
      icon={Zap}
      iconColor="text-emerald-400"
      quality={quality}
      sub="Inductive coupling · 60 Hz analysis"
      onCapture={() => droneApi.captureInspection("power")}
    >
      <div className="grid grid-cols-2 gap-3">
        <Reading label="Voltage" value={voltage} unit="kV" color="text-emerald-400" />
        <Reading label="Current" value={current} unit="A" color="text-emerald-400" />
      </div>
    </LivePanel>
  );
}

function Reading({ label, value, unit, color }) {
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`font-mono text-2xl font-bold tabular-nums ${color}`}>
          {value}
        </span>
        <span className="text-xs text-slate-400">{unit}</span>
      </div>
    </div>
  );
}

function LivePanel({ title, icon: Icon, iconColor, quality, sub, onCapture, children }) {
  const sigBars = Math.round(quality * 5);
  return (
    <section className="rounded-xl border border-line bg-bg-panel">
      <header className="flex items-center justify-between gap-2 border-b border-line bg-bg-card px-4 py-2.5">
        <span className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-slate-300">
          <Icon className={`h-3.5 w-3.5 shrink-0 ${iconColor}`} />
          <span className="truncate">{title}</span>
        </span>
        <SignalQuality bars={sigBars} />
      </header>

      <div className="px-4 pt-4 pb-3">
        {children}
        <p className="mt-2 text-[11px] text-slate-500">{sub}</p>
      </div>

      <div className="border-t border-line bg-bg-card px-4 py-3">
        <button
          type="button"
          onClick={onCapture}
          disabled={quality < 0.15}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white shadow shadow-brand-blue/30 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-bg-input disabled:text-slate-500 disabled:shadow-none"
        >
          <Camera className="h-4 w-4" />
          {quality < 0.15 ? "Signal too weak to capture" : "Capture measurement"}
        </button>
      </div>
    </section>
  );
}

function SignalQuality({ bars }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-400">
      <Signal className="h-3 w-3" />
      <span className="inline-flex items-end gap-0.5">
        {[1, 2, 3, 4, 5].map((b) => (
          <span
            key={b}
            className={`w-1 rounded-sm transition-colors ${
              b <= bars ? "bg-emerald-400" : "bg-slate-700"
            }`}
            style={{ height: `${4 + b * 2}px` }}
          />
        ))}
      </span>
    </span>
  );
}

function InspectionRow({ measurement: m }) {
  const conf = INSPECTORS.find((i) => i.key === m.type) || INSPECTORS[0];
  const Icon = conf.icon;
  return (
    <li className="flex items-center justify-between rounded-lg border border-line bg-bg-card px-3 py-2">
      <div className="flex items-center gap-3">
        <Icon className={`h-4 w-4 ${conf.color}`} />
        <div>
          <div className="text-sm font-semibold text-white">{readingTitle(m)}</div>
          <div className="font-mono text-[11px] text-slate-500">
            {m.lat.toFixed(5)}, {m.lng.toFixed(5)}
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => droneApi.clearInspection(m.id)}
        aria-label="Remove measurement"
        className="text-slate-500 hover:text-red-400"
      >
        <X className="h-4 w-4" />
      </button>
    </li>
  );
}

function readingTitle(m) {
  if (m.type === "power") {
    return `${m.value.voltage.toFixed(1)} kV · ${m.value.current.toFixed(0)} A`;
  }
  return `Ø ${m.value.toFixed(2)} ${m.unit}`;
}
