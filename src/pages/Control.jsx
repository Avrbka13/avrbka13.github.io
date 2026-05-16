import { Package, RefreshCw } from "lucide-react";
import ToolLayout from "../components/ToolLayout.jsx";
import GridMap from "../components/GridMap.jsx";
import { droneApi, useDroneStore, useMission } from "../services/droneStore.js";

export default function Control() {
  useMission("waypoints");
  const { loadedPayloads, droppedPins } = useDroneStore();

  return (
    <ToolLayout
      title="Dropper Control"
      map={<GridMap showWaypoints showDroppedPins />}
    >
      <section className="rounded-xl border border-line bg-bg-panel p-4">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-slate-300">
          Payload
        </h2>

        <div className="flex items-center justify-between rounded-lg bg-bg-card px-4 py-3">
          <div className="flex items-center gap-3">
            <Package className="h-5 w-5 text-brand-blue" />
            <div>
              <div className="text-sm font-semibold text-white">Loaded Payloads</div>
              <div className="text-xs text-slate-400">Ready for release</div>
            </div>
          </div>
          <div className="text-3xl font-bold text-white tabular-nums">{loadedPayloads}</div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {[0, 1].map((slot) => {
            const filled = slot < loadedPayloads;
            return (
              <div
                key={slot}
                className={`flex h-14 items-center justify-center rounded-lg border ${
                  filled
                    ? "border-brand-blue/40 bg-brand-blue/10 text-brand-blue"
                    : "border-line bg-bg-card text-slate-600"
                }`}
                aria-label={filled ? `Payload slot ${slot + 1} loaded` : `Payload slot ${slot + 1} empty`}
              >
                <Package className="h-5 w-5" />
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => droneApi.releasePayload()}
          disabled={loadedPayloads <= 0}
          className="mt-3 w-full rounded-lg bg-red-500 px-4 py-3 text-base font-semibold text-white shadow-lg shadow-red-500/30 transition hover:bg-red-600 disabled:cursor-not-allowed disabled:bg-red-500/30 disabled:text-red-200/50 disabled:shadow-none"
        >
          {loadedPayloads > 0 ? "Release Payload" : "No Payloads Loaded"}
        </button>

        {droppedPins.length > 0 && (
          <button
            type="button"
            onClick={() => droneApi.reloadPayloads(2)}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-bg-card px-3 py-2 text-xs text-slate-300 hover:bg-bg-input"
          >
            <RefreshCw className="h-3 w-3" /> Reload & clear {droppedPins.length} pin
            {droppedPins.length === 1 ? "" : "s"}
          </button>
        )}
      </section>
    </ToolLayout>
  );
}
