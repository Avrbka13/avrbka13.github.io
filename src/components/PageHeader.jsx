import { Link } from "react-router-dom";
import { ArrowLeft, Activity, Navigation, BatteryFull, BatteryLow, BatteryWarning } from "lucide-react";
import { useDroneStore } from "../services/droneStore.js";

export default function PageHeader({ title }) {
  const { connected, battery } = useDroneStore();
  const BatteryIcon = battery > 50 ? BatteryFull : battery > 15 ? BatteryLow : BatteryWarning;
  const batteryColor =
    battery > 50 ? "text-emerald-400" : battery > 15 ? "text-amber-400" : "text-red-500";

  return (
    <div className="flex items-center justify-between gap-2 border-b border-line bg-bg-panel px-3 py-2.5 sm:px-4 sm:py-3">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
        <Link
          to="/"
          aria-label="Back to dashboard"
          className="inline-flex items-center gap-2 rounded-md border border-line bg-bg-card px-2 py-1.5 text-sm text-slate-200 hover:bg-bg-input sm:px-3"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Back</span>
        </Link>
        <div className="flex min-w-0 items-center gap-2">
          <Navigation className="h-4 w-4 shrink-0 text-brand-blue sm:h-5 sm:w-5" />
          <h1 className="truncate text-base font-semibold text-white sm:text-lg">{title}</h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 text-sm sm:gap-3">
        <span
          className={`inline-flex items-center gap-2 rounded-md px-1.5 py-1 sm:px-2 ${
            connected ? "text-emerald-400" : "text-red-400"
          }`}
          aria-label={connected ? "Connected" : "Disconnected"}
        >
          <Activity className="h-4 w-4" />
          <span className="hidden sm:inline">{connected ? "Connected" : "Disconnected"}</span>
        </span>

        <span
          className={`inline-flex items-center gap-1.5 rounded-md border border-line bg-bg-card px-2 py-1 sm:gap-2 sm:px-2.5 ${batteryColor}`}
        >
          <BatteryIcon className="h-4 w-4" />
          <span className="text-xs font-semibold tabular-nums sm:text-sm">{Math.round(battery)}%</span>
        </span>
      </div>
    </div>
  );
}
