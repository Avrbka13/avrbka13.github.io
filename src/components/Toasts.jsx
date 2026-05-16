import { CheckCircle2, AlertTriangle, Info, XCircle } from "lucide-react";
import { useDroneStore } from "../services/droneStore.js";

const KIND_STYLES = {
  success: { icon: CheckCircle2, ring: "ring-emerald-500/30", color: "text-emerald-400" },
  error: { icon: XCircle, ring: "ring-red-500/30", color: "text-red-400" },
  warning: { icon: AlertTriangle, ring: "ring-amber-500/30", color: "text-amber-400" },
  info: { icon: Info, ring: "ring-sky-500/30", color: "text-sky-400" },
};

export default function Toasts() {
  const { notifications } = useDroneStore();

  return (
    <div
      className="pointer-events-none fixed inset-x-3 z-50 flex flex-col gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-80"
      style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      {notifications.map((n) => {
        const conf = KIND_STYLES[n.kind] || KIND_STYLES.info;
        const Icon = conf.icon;
        return (
          <div
            key={n.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-lg border border-line bg-bg-card/95 p-3 text-sm shadow-xl backdrop-blur ring-1 ${conf.ring}`}
            role="status"
          >
            <Icon className={`mt-0.5 h-4 w-4 ${conf.color}`} />
            <p className="flex-1 text-slate-200">{n.message}</p>
          </div>
        );
      })}
    </div>
  );
}
