import { useEffect } from "react";
import { Droplets, Radiation, Radio, Trash2, X } from "lucide-react";
import ToolLayout from "../components/ToolLayout.jsx";
import GridMap from "../components/GridMap.jsx";
import { droneApi, useDroneStore, useMission } from "../services/droneStore.js";

const DETECTORS = [
  {
    key: "chemical",
    label: "Chemical Detection",
    hint: "Drop chemical marker",
    icon: Droplets,
    color: "text-amber-400",
    activeRing: "ring-amber-400/60",
    bgActive: "bg-amber-400/10",
  },
  {
    key: "radiation",
    label: "Radiation Detection",
    hint: "Drop radiation marker",
    icon: Radiation,
    color: "text-red-500",
    activeRing: "ring-red-500/60",
    bgActive: "bg-red-500/10",
  },
  {
    key: "electronic",
    label: "Electronic Field Detection",
    hint: "Drop signal marker",
    icon: Radio,
    color: "text-purple-400",
    activeRing: "ring-purple-400/60",
    bgActive: "bg-purple-400/10",
  },
];

export default function Detection() {
  useMission("grid");
  const { activeDetector, detections, controlMode } = useDroneStore();

  useEffect(() => {
    if (controlMode !== "autonomous") {
      droneApi.setControlMode("autonomous", { silent: true });
    }
  }, [controlMode]);

  useEffect(
    () => () => {
      droneApi.setActiveDetector(null);
    },
    []
  );

  return (
    <ToolLayout
      title="Detection Sweep"
      map={<GridMap showDetections detectionFieldHint />}
    >
      <section className="rounded-xl border border-line bg-bg-panel p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
          Detection Controls
        </h2>
        <div className="flex flex-col gap-2">
          {DETECTORS.map((d) => (
            <DetectorButton
              key={d.key}
              config={d}
              active={activeDetector === d.key}
              onClick={() => droneApi.setActiveDetector(d.key)}
            />
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-line bg-bg-panel p-4">
        <header className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
            Detections
          </h2>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-500 tabular-nums">{detections.length} total</span>
            {detections.length > 0 && (
              <button
                type="button"
                onClick={() => droneApi.clearAll()}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
          </div>
        </header>

        {detections.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No detections recorded. Click a detection button to start the sweep.
          </p>
        ) : (
          <ul className="flex max-h-[440px] flex-col gap-2 overflow-y-auto pr-1">
            {detections.map((d) => (
              <DetectionRow key={d.id} detection={d} />
            ))}
          </ul>
        )}
      </section>
    </ToolLayout>
  );
}

function DetectorButton({ config, active, onClick }) {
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

function DetectionRow({ detection: d }) {
  const conf = DETECTORS.find((x) => x.key === d.type) || DETECTORS[0];
  const Icon = conf.icon;
  return (
    <li className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg-card px-3 py-2">
      <div className="flex min-w-0 items-center gap-3">
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-bg ring-2 ring-bg ${pinBg(d.type)}`}
          aria-label={`Detection ${d.seq}`}
        >
          {d.seq}
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-semibold capitalize text-white">
            <Icon className={`h-3.5 w-3.5 ${conf.color}`} />
            {d.type}
          </div>
          <div className="truncate font-mono text-xs text-slate-400">{readingLabel(d)}</div>
        </div>
      </div>
      <button
        type="button"
        onClick={() => droneApi.clearDetection(d.id)}
        aria-label="Remove detection"
        className="shrink-0 text-slate-500 hover:text-red-400"
      >
        <X className="h-4 w-4" />
      </button>
    </li>
  );
}

function pinBg(type) {
  if (type === "chemical") return "bg-amber-400";
  if (type === "radiation") return "bg-red-500";
  return "bg-purple-500";
}

function readingLabel(d) {
  if (d.type === "electronic") {
    return `${d.value.mhz} MHz @ ${d.value.dbm} dBm`;
  }
  return `${d.value} ${d.unit}`;
}
