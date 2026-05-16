import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  Navigation,
  ShieldCheck,
  LogOut,
  Settings as SettingsIcon,
  ChevronDown,
  History,
  Menu,
  X,
} from "lucide-react";
import { useDroneStore } from "../services/droneStore.js";
import { currentUser } from "../services/user.js";
import { dialogApi } from "../services/dialog.js";

const NAV = [
  { to: "/", label: "Dashboard", end: true },
  { to: "/control", label: "Control" },
  { to: "/detection", label: "Detection" },
  { to: "/utility", label: "Utility" },
  { to: "/missions", label: "Missions" },
];

export default function Header() {
  const { connected } = useDroneStore();
  const { pathname } = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Lock background scroll while the drawer is open.
  useEffect(() => {
    if (!drawerOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen]);

  return (
    <header
      className="relative z-30 flex items-center justify-between gap-2 border-b border-line bg-bg-panel/95 px-3 py-2.5 backdrop-blur sm:px-5"
      style={{ paddingTop: "max(0.625rem, env(safe-area-inset-top))" }}
    >
      <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-300 hover:bg-bg-card md:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link to="/" className="group flex min-w-0 items-center gap-2.5">
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-blue to-purple-500 shadow-glow">
            <Navigation
              className="h-4 w-4 -rotate-12 text-white"
              fill="white"
              strokeWidth={1}
            />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="text-sm font-bold uppercase tracking-[0.18em] text-white">
              REVRB
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500 sm:block">
              Payload Control Software
            </span>
          </span>
        </Link>
      </div>

      <nav className="hidden items-center gap-0.5 md:flex" aria-label="Primary">
        {NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            className={({ isActive }) =>
              `rounded-md px-3 py-1.5 text-sm font-medium transition ${
                isActive
                  ? "bg-bg-card text-white"
                  : "text-slate-400 hover:bg-bg-card/60 hover:text-slate-200"
              }`
            }
          >
            {n.label}
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center gap-2">
        <span
          className="hidden items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-300 xl:inline-flex"
          title="End-to-end encrypted control link"
        >
          <ShieldCheck className="h-3 w-3" /> Encrypted
        </span>

        <span
          className={`hidden items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider lg:inline-flex ${
            connected
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/30 bg-red-500/10 text-red-300"
          }`}
        >
          <span
            className={`relative inline-block h-1.5 w-1.5 rounded-full ${
              connected ? "bg-emerald-400" : "bg-red-400"
            }`}
          >
            {connected && (
              <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/60" />
            )}
          </span>
          {connected ? "Link Active" : "Offline"}
        </span>

        {/* On mobile we show a tiny connection dot in place of the pill. */}
        <span
          aria-label={connected ? "Link active" : "Offline"}
          className={`relative inline-flex h-2 w-2 rounded-full lg:hidden ${
            connected ? "bg-emerald-400" : "bg-red-400"
          }`}
        >
          {connected && (
            <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400/60" />
          )}
        </span>

        <UserMenu key={pathname} />
      </div>

      {drawerOpen && (
        <MobileDrawer onClose={() => setDrawerOpen(false)} connected={connected} />
      )}
    </header>
  );
}

function MobileDrawer({ onClose, connected }) {
  // Portal to <body> so the drawer's `fixed inset-0` is sized against the
  // viewport rather than the header — the header uses `backdrop-blur`,
  // which makes any ancestor a containing block for its fixed children.
  return createPortal(
    <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true">
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />
      <aside
        className="relative ml-0 flex h-full w-72 max-w-[85%] flex-col bg-bg-panel shadow-2xl"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-brand-blue to-purple-500">
              <Navigation
                className="h-3.5 w-3.5 -rotate-12 text-white"
                fill="white"
                strokeWidth={1}
              />
            </span>
            <span className="text-sm font-bold uppercase tracking-[0.18em] text-white">
              REVRB
            </span>
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-bg-card hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <nav className="flex flex-col gap-0.5 px-2 py-3" aria-label="Primary">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              onClick={onClose}
              className={({ isActive }) =>
                `rounded-md px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-bg-card text-white"
                    : "text-slate-300 hover:bg-bg-card/60 hover:text-white"
                }`
              }
            >
              {n.label}
            </NavLink>
          ))}
          <div className="my-2 border-t border-line" />
          <NavLink
            to="/settings"
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2 rounded-md px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-bg-card text-white"
                  : "text-slate-300 hover:bg-bg-card/60 hover:text-white"
              }`
            }
          >
            <SettingsIcon className="h-4 w-4 text-slate-500" /> Settings
          </NavLink>
        </nav>

        <footer className="mt-auto border-t border-line px-4 py-3 text-[11px]">
          <div className="flex items-center justify-between text-slate-400">
            <span>Status</span>
            <span
              className={`inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider ${
                connected ? "text-emerald-300" : "text-red-300"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  connected ? "bg-emerald-400" : "bg-red-400"
                }`}
              />
              {connected ? "Link Active" : "Offline"}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-slate-500">
            <span>Encryption</span>
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-emerald-300" /> AES-256
            </span>
          </div>
        </footer>
      </aside>
    </div>,
    document.body
  );
}

function UserMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full border border-line bg-bg-card py-1 pl-1 pr-2 text-sm text-slate-200 hover:bg-bg-input md:pr-2"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-purple-500 text-xs font-bold text-white">
          {currentUser.initials}
        </span>
        <span className="hidden flex-col text-left leading-tight lg:flex">
          <span className="whitespace-nowrap text-xs font-semibold text-white">
            {currentUser.name}
          </span>
          <span className="whitespace-nowrap text-[10px] uppercase tracking-wider text-slate-500">
            {currentUser.callSign}
          </span>
        </span>
        <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 lg:block" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-64 origin-top-right rounded-xl border border-line bg-bg-panel p-1.5 shadow-2xl"
        >
          <div className="rounded-lg bg-bg-card px-3 py-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-blue to-purple-500 text-sm font-bold text-white">
                {currentUser.initials}
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-white">{currentUser.name}</div>
                <div className="truncate text-[11px] text-slate-400">{currentUser.email}</div>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                {currentUser.role}
              </span>
              <span className="rounded bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-300">
                {currentUser.clearance}
              </span>
            </div>
          </div>

          <div className="mt-1">
            <MenuLink to="/missions" icon={History}>
              Mission log
            </MenuLink>
            <MenuLink to="/settings" icon={SettingsIcon}>
              Settings
            </MenuLink>
            <button
              type="button"
              onClick={() =>
                dialogApi.alert({
                  title: "Sign-out unavailable",
                  message:
                    "Sign-out is mocked in this prototype — no real auth session to end.",
                })
              }
              role="menuitem"
              className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-bg-card"
            >
              <LogOut className="h-4 w-4 text-slate-500" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function MenuLink({ to, icon: Icon, children }) {
  return (
    <Link
      to={to}
      role="menuitem"
      className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-slate-300 hover:bg-bg-card"
    >
      <Icon className="h-4 w-4 text-slate-500" /> {children}
    </Link>
  );
}
