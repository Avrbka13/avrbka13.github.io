import PageHeader from "./PageHeader.jsx";
import TelemetryPanel from "./TelemetryPanel.jsx";

// Shared frame for the three operating tools (Control, Detection, Utility).
//
// Layout:
//  - Mobile  (<md): stacked column — map on top (~45% of available height),
//                   telemetry + tool controls scroll below it.
//  - Desktop (md+): map on the left, fixed 360 px control rail on the right.
export default function ToolLayout({ title, map, children }) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <PageHeader title={title} />
      <div className="flex min-h-0 flex-1 flex-col md:grid md:grid-cols-[1fr_360px]">
        <div className="relative h-[45vh] min-h-[260px] border-b border-line bg-bg md:h-auto md:border-b-0 md:border-r">
          {map}
        </div>
        <aside
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto bg-bg p-3 no-scrollbar sm:p-4 md:gap-4 md:p-5"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <TelemetryPanel />
          {children}
        </aside>
      </div>
    </div>
  );
}
