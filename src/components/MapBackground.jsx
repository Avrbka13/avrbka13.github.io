import { useEffect, useRef } from "react";
import L from "leaflet";
import { BASE_LAT, BASE_LNG } from "../lib/geo.js";
import { useSettings } from "../services/settings.js";

// Non-interactive Leaflet map used as the backdrop for our normalised
// coordinate-space overlays. Tile provider switches based on the user's
// "map style" preference in Settings.

const STYLES = {
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    subdomains: "abcd",
    maxZoom: 19,
    attribution: "© OpenStreetMap · © CARTO",
  },
  light: {
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    subdomains: "abcd",
    maxZoom: 19,
    attribution: "© OpenStreetMap · © CARTO",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    subdomains: "",
    maxZoom: 19,
    attribution: "© Esri",
  },
};

// The 0..1 simulation grid covers roughly a small block.
const SPAN_LAT = 0.004;
const SPAN_LNG = 0.005;

export default function MapBackground({ className = "" }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const { mapStyle } = useSettings();

  // Initialise the map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      boxZoom: false,
      keyboard: false,
      tap: false,
      inertia: false,
      zoomAnimation: false,
      fadeAnimation: false,
    });

    const bounds = L.latLngBounds(
      [BASE_LAT - SPAN_LAT / 2, BASE_LNG - SPAN_LNG / 2],
      [BASE_LAT + SPAN_LAT / 2, BASE_LNG + SPAN_LNG / 2]
    );

    map.fitBounds(bounds, { animate: false });

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
      map.fitBounds(bounds, { animate: false });
    });
    ro.observe(containerRef.current);

    mapRef.current = map;
    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Swap the tile layer whenever the map style preference changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const conf = STYLES[mapStyle] || STYLES.dark;
    const next = L.tileLayer(conf.url, {
      maxZoom: conf.maxZoom,
      subdomains: conf.subdomains,
      attribution: conf.attribution,
    });
    next.addTo(map);
    // Remove the previous layer after the new one is ready to draw, so
    // there's no flash of blank background between switches.
    const previous = layerRef.current;
    layerRef.current = next;
    if (previous) {
      next.once("load", () => map.removeLayer(previous));
      // Fallback in case `load` never fires (e.g. tiles cached).
      setTimeout(() => {
        if (map.hasLayer(previous)) map.removeLayer(previous);
      }, 800);
    }
  }, [mapStyle]);

  // The vignette only makes sense on the dark tiles — on light or satellite
  // it muddies the scene. Show a subtle outline-only vignette instead.
  const vignette =
    mapStyle === "dark"
      ? "radial-gradient(circle at 50% 50%, transparent 30%, rgba(0,0,0,0.45) 80%)"
      : "radial-gradient(circle at 50% 50%, transparent 60%, rgba(0,0,0,0.25) 95%)";

  return (
    <div className={`relative h-full w-full ${className}`}>
      <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: vignette }}
      />
      <div className="pointer-events-none absolute bottom-1 right-2 text-[10px] text-slate-500/70">
        {(STYLES[mapStyle] || STYLES.dark).attribution}
      </div>
    </div>
  );
}
