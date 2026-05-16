import { useMemo, useState } from "react";
import { Filter, Clock, MapPin, Package, Radio, CircuitBoard, CheckCircle2, AlertTriangle, Search } from "lucide-react";
import { missions, formatRelative } from "../services/missionLog.js";
import { useSettings } from "../services/settings.js";
import { formatDistanceKm } from "../lib/format.js";
import { dialogApi } from "../services/dialog.js";

const TYPES = [
  { key: "all", label: "All" },
  { key: "control", label: "Payload" },
  { key: "detection", label: "Detection" },
  { key: "utility", label: "Utility" },
];

export default function MissionsPage() {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(missions[0]?.id);
  const { units } = useSettings();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return missions.filter((m) => {
      if (filter !== "all" && m.typeKey !== filter) return false;
      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        m.type.toLowerCase().includes(q) ||
        m.site.toLowerCase().includes(q) ||
        m.notes.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  const selected = filtered.find((m) => m.id === selectedId) || filtered[0];

  return (
    <main
      className="flex-1 overflow-y-auto bg-bg"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              Mission History
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">Missions</h1>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Audit trail of every flight, with full telemetry, drops, and detections.
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ID, site, notes…"
              className="w-full rounded-lg border border-line bg-bg-panel pl-9 pr-3 py-2 text-sm text-slate-200 placeholder:text-slate-500 focus:border-brand-blue/70 focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
            />
          </div>
        </header>

        <div className="mt-5 flex items-center gap-2 text-xs">
          <Filter className="h-3.5 w-3.5 text-slate-500" />
          <span className="text-slate-500">Filter</span>
          <div className="inline-flex rounded-lg border border-line bg-bg-panel p-1">
            {TYPES.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setFilter(t.key)}
                className={`rounded-md px-3 py-1 font-semibold transition ${
                  filter === t.key
                    ? "bg-brand-blue text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr]">
          {/* List */}
          <section className="overflow-hidden rounded-2xl border border-line bg-bg-panel">
            {filtered.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-slate-500">
                No missions match the current filter.
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {filtered.map((m) => {
                  const isActive = selected?.id === m.id;
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(m.id)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition sm:gap-4 sm:px-5 ${
                          isActive ? "bg-bg-card" : "hover:bg-bg-card/60"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <StatusIcon status={m.status} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="truncate font-medium text-white">{m.type}</span>
                              <span className="shrink-0 rounded bg-bg-input px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                {m.id}
                              </span>
                            </div>
                            <div className="truncate text-xs text-slate-500">{m.site}</div>
                          </div>
                        </div>
                        <div className="hidden text-right text-xs text-slate-400 sm:block">
                          <div>
                            {m.durationMin} min · {formatDistanceKm(m.distanceKm, units)}
                          </div>
                          <div className="text-slate-500">{formatRelative(m.startedAt)}</div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Detail */}
          <section className="rounded-2xl border border-line bg-bg-panel p-5">
            {!selected ? (
              <div className="py-12 text-center text-sm text-slate-500">
                Select a mission to view details.
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider">
                      <StatusBadge status={selected.status} />
                      <span className="rounded bg-bg-card px-1.5 py-0.5 text-slate-400">
                        {selected.id}
                      </span>
                    </div>
                    <h2 className="mt-2 text-xl font-bold text-white">{selected.type}</h2>
                    <p className="text-sm text-slate-400">{selected.site}</p>
                  </div>
                  <div className="text-right text-xs text-slate-500">
                    {new Date(selected.startedAt).toLocaleString()}
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <DetailStat icon={Clock} label="Duration" value={`${selected.durationMin} min`} />
                  <DetailStat icon={MapPin} label="Distance" value={formatDistanceKm(selected.distanceKm, units)} />
                  <DetailStat icon={Package} label="Payloads" value={selected.payloadsDropped} />
                  <DetailStat icon={Radio} label="Detections" value={selected.detections} />
                  <DetailStat icon={CircuitBoard} label="Inspections" value={selected.inspections} />
                  <DetailStat icon={Clock} label="When" value={formatRelative(selected.startedAt)} />
                </div>

                <div className="mt-5 rounded-lg border border-line bg-bg-card p-4">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Operator notes
                  </div>
                  <p className="mt-1 text-sm text-slate-200">{selected.notes}</p>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                  <span>Pilot · {selected.pilot}</span>
                  <button
                    type="button"
                    onClick={() =>
                      dialogApi.alert({
                        title: "Export unavailable",
                        message:
                          "Flight data export is mocked in this prototype — wire this to your mission API to enable CSV / KML downloads.",
                      })
                    }
                    className="text-brand-blue hover:text-blue-400"
                  >
                    Export flight data →
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function StatusIcon({ status }) {
  if (status === "completed") {
    return <CheckCircle2 className="h-5 w-5 text-emerald-400" />;
  }
  if (status === "aborted") {
    return <AlertTriangle className="h-5 w-5 text-amber-400" />;
  }
  return <Clock className="h-5 w-5 text-slate-500" />;
}

function StatusBadge({ status }) {
  const map = {
    completed: { label: "Completed", cls: "bg-emerald-500/10 text-emerald-300" },
    aborted: { label: "Aborted", cls: "bg-amber-500/10 text-amber-300" },
  };
  const conf = map[status] || { label: status, cls: "bg-slate-500/10 text-slate-300" };
  return <span className={`rounded px-1.5 py-0.5 font-semibold uppercase tracking-wider ${conf.cls}`}>{conf.label}</span>;
}

function DetailStat({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-line bg-bg-card px-3 py-2.5">
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-bg-input text-slate-400">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div>
        <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
        <div className="text-sm font-semibold text-white tabular-nums">{value}</div>
      </div>
    </div>
  );
}
