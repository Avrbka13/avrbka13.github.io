import { Ruler, Map, Bell, Gauge, Radio, ShieldCheck, RotateCcw, KeyRound, Volume2 } from "lucide-react";
import { settingsApi, useSettings } from "../services/settings.js";
import { currentUser } from "../services/user.js";
import { dialogApi } from "../services/dialog.js";

export default function SettingsPage() {
  const settings = useSettings();

  return (
    <main
      className="flex-1 overflow-y-auto bg-bg"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        <header>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
            Account
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">Settings</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage operator preferences, telemetry, and notification rules.
          </p>
        </header>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Profile card */}
          <section className="rounded-2xl border border-line bg-bg-panel p-5 md:col-span-1">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Operator
            </h2>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-purple-500 text-base font-bold text-white">
                {currentUser.initials}
              </span>
              <div>
                <div className="text-sm font-semibold text-white">{currentUser.name}</div>
                <div className="text-xs text-slate-400">{currentUser.email}</div>
              </div>
            </div>
            <dl className="mt-4 space-y-2 text-xs">
              <Row label="Call sign" value={currentUser.callSign} />
              <Row label="Role" value={currentUser.role} />
              <Row label="Clearance" value={currentUser.clearance} />
              <Row label="Operator ID" value={currentUser.id} mono />
            </dl>

            <div className="mt-4 rounded-lg border border-line bg-bg-card p-3">
              <div className="flex items-center gap-2 text-xs text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                Two-factor authentication enabled
              </div>
              <button
                type="button"
                onClick={() =>
                  dialogApi.alert({
                    title: "Re-enrolment unavailable",
                    message:
                      "Device re-enrolment is mocked in this prototype. In production this would launch the WebAuthn flow.",
                  })
                }
                className="mt-2 inline-flex items-center gap-1.5 text-xs text-brand-blue hover:text-blue-400"
              >
                <KeyRound className="h-3 w-3" /> Re-enroll device
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-bg-panel p-5 md:col-span-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Display & Telemetry
            </h2>

            <div className="mt-4 space-y-5">
              <SettingGroup
                icon={Ruler}
                title="Units"
                description="Distance, speed, and measurement units."
              >
                <SegmentedControl
                  value={settings.units}
                  options={[
                    { value: "metric", label: "Metric (m / km / km·h)" },
                    { value: "imperial", label: "Imperial (ft / mi / mph)" },
                  ]}
                  onChange={(v) => settingsApi.set({ units: v })}
                />
              </SettingGroup>

              <SettingGroup
                icon={Map}
                title="Map style"
                description="Base map appearance for tool views."
              >
                <SegmentedControl
                  value={settings.mapStyle}
                  options={[
                    { value: "dark", label: "Dark" },
                    { value: "light", label: "Light" },
                    { value: "satellite", label: "Satellite" },
                  ]}
                  onChange={(v) => settingsApi.set({ mapStyle: v })}
                />
              </SettingGroup>

              <SettingGroup
                icon={Gauge}
                title="Telemetry refresh"
                description="How often the side panel updates from the drone."
              >
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={1}
                    max={20}
                    step={1}
                    value={settings.refreshRateHz}
                    onChange={(e) => settingsApi.set({ refreshRateHz: Number(e.target.value) })}
                    className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-bg-input accent-brand-blue"
                  />
                  <span className="w-14 text-right font-mono text-sm font-semibold text-white tabular-nums">
                    {settings.refreshRateHz} Hz
                  </span>
                </div>
              </SettingGroup>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-bg-panel p-5 md:col-span-3">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              Notifications & Safety
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3">
              <ToggleRow
                icon={Bell}
                title="Battery alerts"
                description="Notify when battery falls below 15%."
                checked={settings.notifications.battery}
                onChange={(v) => settingsApi.setNotification("battery", v)}
              />
              <ToggleRow
                icon={Radio}
                title="Detection alerts"
                description="Notify when a detection sweep records a hit above threshold."
                checked={settings.notifications.detection}
                onChange={(v) => settingsApi.setNotification("detection", v)}
              />
              <ToggleRow
                icon={Bell}
                title="Payload events"
                description="Notify on every payload release."
                checked={settings.notifications.payload}
                onChange={(v) => settingsApi.setNotification("payload", v)}
              />
              <ToggleRow
                icon={Volume2}
                title="Voice alerts"
                description="Read critical alerts aloud via the ground station speaker."
                checked={settings.voiceAlerts}
                onChange={(v) => settingsApi.set({ voiceAlerts: v })}
              />
            </div>

            <div className="mt-5 flex items-center justify-between rounded-lg border border-line bg-bg-card px-4 py-3">
              <div>
                <div className="text-sm font-semibold text-white">Reset to defaults</div>
                <div className="text-xs text-slate-400">Restore all settings to factory values.</div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const ok = await dialogApi.confirm({
                    title: "Reset all preferences?",
                    message:
                      "This restores units, map style, refresh rate, and notifications to factory defaults. Cannot be undone.",
                    confirmLabel: "Reset",
                    cancelLabel: "Keep settings",
                    destructive: true,
                  });
                  if (ok) settingsApi.reset();
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-line bg-bg-panel px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-bg-input"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}

function Row({ label, value, mono = false }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-slate-500">{label}</dt>
      <dd className={`text-slate-200 ${mono ? "font-mono text-[11px]" : ""}`}>{value}</dd>
    </div>
  );
}

function SettingGroup({ icon: Icon, title, description, children }) {
  return (
    <div>
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-bg-card text-slate-400">
          <Icon className="h-4 w-4" />
        </span>
        <div className="flex-1">
          <div className="text-sm font-semibold text-white">{title}</div>
          <p className="text-xs text-slate-500">{description}</p>
          <div className="mt-2">{children}</div>
        </div>
      </div>
    </div>
  );
}

function SegmentedControl({ value, options, onChange }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-line bg-bg-card p-1">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
            value === opt.value
              ? "bg-brand-blue text-white shadow"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function ToggleRow({ icon: Icon, title, description, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-line bg-bg-card px-4 py-3">
      <div className="flex items-start gap-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-bg-input text-slate-400">
          <Icon className="h-3.5 w-3.5" />
        </span>
        <div>
          <div className="text-sm font-medium text-white">{title}</div>
          <div className="text-xs text-slate-500">{description}</div>
        </div>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </label>
  );
}

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-brand-blue" : "bg-bg-input"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-4" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}
