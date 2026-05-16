import { Link } from "react-router-dom";
import {
  Navigation,
  Radar,
  Zap,
  ArrowUpRight,
  ShieldCheck,
  MapPin,
  Activity,
  Clock,
  Package,
  Radio,
  CircuitBoard,
} from "lucide-react";
import { useDroneStore } from "../services/droneStore.js";
import { useSettings } from "../services/settings.js";
import { currentUser } from "../services/user.js";
import { missions, getMissionStats, formatRelative } from "../services/missionLog.js";
import { BASE_LAT, BASE_LNG } from "../lib/geo.js";
import { formatSpeed, formatDistanceKm, formatMinutes } from "../lib/format.js";

const TOOLS = [
  {
    to: "/control",
    title: "Dropper Control",
    description: "Plan waypoints and release payloads with autonomous or manual control.",
    icon: Navigation,
    accent: "from-brand-blue/90 to-blue-500/70",
    chip: "Flight",
  },
  {
    to: "/detection",
    title: "Detection Sweep",
    description: "Survey for chemical, radiation, or RF signatures in a grid pattern.",
    icon: Radar,
    accent: "from-purple-500/90 to-fuchsia-500/70",
    chip: "Survey",
  },
  {
    to: "/utility",
    title: "Utility Inspection",
    description: "Measure conductor diameter and live current / voltage along power lines.",
    icon: Zap,
    accent: "from-amber-500/90 to-orange-500/70",
    chip: "Inspect",
  },
];

export default function Dashboard() {
  const { battery, speed, connected } = useDroneStore();
  const { units } = useSettings();
  const stats = getMissionStats();
  const recent = missions.slice(0, 4);

  return (
    <main
      className="flex-1 overflow-y-auto bg-bg"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Greeting / mission status */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Operations Console
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Good flying, {currentUser.name.split(" ")[0]}.
            </h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {currentUser.callSign} · {currentUser.role} · {currentUser.clearance} clearance
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
            <MapPin className="h-4 w-4" />
            <span>UMD UAS Test Site · California, MD</span>
            <span className="font-mono text-[11px] text-slate-500">
              {BASE_LAT.toFixed(4)}, {BASE_LNG.toFixed(4)}
            </span>
          </div>
        </div>

        {/* Active asset card */}
        <section className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="overflow-hidden rounded-2xl border border-line bg-gradient-to-br from-bg-panel via-bg-card to-bg-panel p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-blue to-purple-500 shadow-glow">
                  <Navigation className="h-5 w-5 -rotate-12 text-white" fill="white" strokeWidth={1} />
                </span>
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Active Asset
                  </div>
                  <div className="truncate text-lg font-semibold text-white">REVRB Quad</div>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider ${
                  connected
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-red-500/30 bg-red-500/10 text-red-300"
                }`}
              >
                <Activity className="h-3 w-3" />
                {connected ? "Link Active" : "Offline"}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4">
              <BigStat label="Battery" value={`${Math.round(battery)}%`} accent={battery > 50 ? "text-emerald-400" : "text-amber-400"} />
              <BigStat label="Speed" value={formatSpeed(speed, units)} />
              <BigStat label="Encryption" value="AES-256" accent="text-sky-300" icon={ShieldCheck} />
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/control"
                className="inline-flex items-center gap-2 rounded-lg bg-brand-blue px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-blue/30 transition hover:bg-blue-500"
              >
                Resume control
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                to="/missions"
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-bg-card px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-bg-input"
              >
                Mission log
              </Link>
            </div>
          </div>

          {/* Quick summary */}
          <div className="rounded-2xl border border-line bg-bg-panel p-4 sm:p-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Fleet activity · last 7 days
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-x-4">
              <SmallStat icon={Clock} label="Flight time" value={formatMinutes(stats.totalMinutes)} />
              <SmallStat icon={MapPin} label="Distance" value={formatDistanceKm(stats.totalDistance, units)} />
              <SmallStat icon={Package} label="Payloads released" value={stats.totalPayloads} />
              <SmallStat icon={Radio} label="Detections" value={stats.totalDetections} />
              <SmallStat icon={CircuitBoard} label="Inspections" value={stats.totalInspections} />
              <SmallStat icon={Activity} label="Flights" value={stats.totalFlights} />
            </div>
          </div>
        </section>

        {/* Tool launchers */}
        <section className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            Launch a tool
          </h2>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {TOOLS.map((t) => (
              <Link
                key={t.to}
                to={t.to}
                className="group relative overflow-hidden rounded-2xl border border-line bg-bg-panel p-5 transition hover:border-line-strong"
              >
                <div className={`absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gradient-to-br ${t.accent} opacity-30 blur-2xl transition group-hover:opacity-50`} />
                <div className="relative flex items-start justify-between">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${t.accent} text-white shadow-lg`}>
                    <t.icon className="h-5 w-5" strokeWidth={1.8} />
                  </span>
                  <span className="rounded-full border border-line bg-bg-card px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {t.chip}
                  </span>
                </div>
                <h3 className="relative mt-4 text-lg font-semibold text-white">
                  {t.title}
                </h3>
                <p className="relative mt-1 text-sm text-slate-400">{t.description}</p>
                <span className="relative mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-blue transition group-hover:gap-2">
                  Open <ArrowUpRight className="h-4 w-4" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Recent missions */}
        <section className="mt-8 rounded-2xl border border-line bg-bg-panel">
          <header className="flex items-center justify-between border-b border-line px-5 py-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Recent missions
            </h2>
            <Link to="/missions" className="text-xs font-medium text-brand-blue hover:text-blue-400">
              View all →
            </Link>
          </header>
          <ul className="divide-y divide-line">
            {recent.map((m) => (
              <li
                key={m.id}
                className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <StatusDot status={m.status} />
                  <div className="min-w-0">
                    <div className="truncate font-medium text-white">{m.type}</div>
                    <div className="truncate text-xs text-slate-500">
                      {m.site} · {m.id}
                    </div>
                  </div>
                </div>
                <div className="hidden text-right text-xs text-slate-400 sm:block">
                  <div>
                    {m.durationMin} min · {formatDistanceKm(m.distanceKm, units)}
                  </div>
                  <div className="text-slate-500">{formatRelative(m.startedAt)}</div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}

function BigStat({ label, value, accent = "text-white", icon: Icon }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </div>
      <div
        className={`mt-1 flex items-center gap-1.5 whitespace-nowrap font-mono text-lg font-bold tabular-nums sm:text-2xl ${accent}`}
      >
        {Icon && <Icon className="hidden h-5 w-5 shrink-0 sm:inline-block" />}
        <span className="truncate">{value}</span>
      </div>
    </div>
  );
}

function SmallStat({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bg-card text-slate-400">
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
        <div className="text-sm font-semibold text-white tabular-nums">{value}</div>
      </div>
    </div>
  );
}

function StatusDot({ status }) {
  const color =
    status === "completed"
      ? "bg-emerald-400"
      : status === "aborted"
        ? "bg-amber-400"
        : "bg-slate-500";
  return <span className={`inline-block h-2 w-2 rounded-full ${color}`} />;
}
