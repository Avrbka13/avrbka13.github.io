import { Routes, Route } from "react-router-dom";
import Header from "./components/Header.jsx";
import Toasts from "./components/Toasts.jsx";
import Dialog from "./components/Dialog.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Control from "./pages/Control.jsx";
import Detection from "./pages/Detection.jsx";
import Utility from "./pages/Utility.jsx";
import Missions from "./pages/Missions.jsx";
import Settings from "./pages/Settings.jsx";
import NotFound from "./pages/NotFound.jsx";

export default function App() {
  return (
    <div className="flex h-screen min-h-0 flex-col bg-bg text-slate-200">
      <Header />
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/control" element={<Control />} />
          <Route path="/detection" element={<Detection />} />
          <Route path="/utility" element={<Utility />} />
          <Route path="/missions" element={<Missions />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </ErrorBoundary>
      <Toasts />
      <Dialog />
    </div>
  );
}
