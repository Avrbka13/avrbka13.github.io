import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-20">
      <div className="max-w-md text-center">
        <Compass className="mx-auto h-12 w-12 text-brand-blue" />
        <h1 className="mt-4 text-4xl font-bold text-white">Off the map</h1>
        <p className="mt-2 text-slate-400">
          That page doesn't exist. Let's get you back on course.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-lg bg-brand-blue px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500"
        >
          Return Home
        </Link>
      </div>
    </main>
  );
}
