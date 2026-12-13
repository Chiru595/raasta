"use client";
// Leaflet + OpenStreetMap (no key). Imported with next/dynamic({ ssr: false }) so Leaflet
// only ever loads in the browser.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo, useRef } from "react";
import { MapContainer, Marker, TileLayer, Polyline, useMap, CircleMarker } from "react-leaflet";
import type { LatLng } from "@/lib/geo";

const pinIcon = (tone: "accent" | "danger") =>
  L.divIcon({
    className: "",
    iconSize: [34, 44],
    iconAnchor: [17, 42],
    html: `<svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg">
      <path d="M17 43s14-14.6 14-26A14 14 0 0 0 3 17c0 11.4 14 26 14 26z" fill="${tone === "danger" ? "#D92D20" : "#0B7A5E"}" stroke="#fff" stroke-width="2"/>
      <path d="M11 18.5l6-5 6 5V24h-4v-3.5h-4V24h-4z" fill="#fff"/></svg>`,
  });

function fitView(map: L.Map, pin: LatLng | null, me: LatLng | null) {
  if (pin && me) map.fitBounds(L.latLngBounds([pin, me]).pad(0.35), { maxZoom: 17, animate: true });
  else if (pin) map.setView(pin, Math.max(map.getZoom(), 16), { animate: true });
  else if (me) map.setView(me, Math.max(map.getZoom(), 16), { animate: true });
}

/**
 * Keeps the pin (and the visitor) in view as GPS updates, until the user drags the map to look
 * around; the re-center button brings the view back and resumes following.
 */
function Fit({ pin, me }: { pin: LatLng | null; me: LatLng | null }) {
  const map = useMap();
  const follow = useRef(true);
  const btn = useRef<HTMLDivElement>(null);
  const latest = useRef({ pin, me });
  latest.current = { pin, me };
  useEffect(() => {
    const stop = () => (follow.current = false);
    map.on("dragstart", stop);
    return () => {
      map.off("dragstart", stop);
    };
  }, [map]);
  useEffect(() => {
    const el = btn.current;
    if (!el) return;
    // Leaflet stops clicks here so they don't pan the map, which also hides them from React's
    // onClick; so the button uses a native listener.
    L.DomEvent.disableClickPropagation(el);
    L.DomEvent.disableScrollPropagation(el);
    const recenter = () => {
      follow.current = true;
      fitView(map, latest.current.pin, latest.current.me);
    };
    el.addEventListener("click", recenter);
    return () => el.removeEventListener("click", recenter);
  }, [map]);
  useEffect(() => {
    if (follow.current) fitView(map, pin, me);
  }, [map, pin?.lat, pin?.lng, me?.lat, me?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="leaflet-bottom leaflet-right" style={{ marginBottom: 22 }}>
      <div ref={btn} className="leaflet-control" style={{ marginRight: 10 }}>
        <button
          type="button"
          aria-label="Re-center map"
          title="Re-center map"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-ink shadow-md ring-1 ring-line active:scale-95"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none" />
            <circle cx="12" cy="12" r="7.5" />
            <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" />
          </svg>
        </button>
      </div>
    </div>
  );
}

interface Props {
  pin: LatLng | null;
  me?: LatLng | null;
  draggable?: boolean;
  onPinChange?: (p: LatLng) => void;
  tone?: "accent" | "danger";
  className?: string;
}

export default function MapView({ pin, me = null, draggable, onPinChange, tone = "accent", className = "h-56" }: Props) {
  const icon = useMemo(() => pinIcon(tone), [tone]);
  const center = pin ?? me ?? { lat: 12.9716, lng: 77.5946 };
  return (
    <div className={`overflow-hidden rounded-2xl border border-line ${className}`}>
      <MapContainer center={center} zoom={16} scrollWheelZoom={false} className="h-full w-full" attributionControl={true}>
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          maxZoom={19}
        />
        {pin && (
          <Marker
            position={pin}
            icon={icon}
            draggable={draggable}
            eventHandlers={
              draggable && onPinChange
                ? {
                    dragend: (e) => {
                      const ll = (e.target as L.Marker).getLatLng();
                      onPinChange({ lat: ll.lat, lng: ll.lng });
                    },
                  }
                : undefined
            }
          />
        )}
        {me && (
          <>
            <CircleMarker center={me} radius={14} pathOptions={{ color: "#2563EB", weight: 0, fillOpacity: 0.15 }} />
            <CircleMarker center={me} radius={7} pathOptions={{ color: "#fff", weight: 2.5, fillColor: "#2563EB", fillOpacity: 1 }} />
          </>
        )}
        {pin && me && <Polyline positions={[me, pin]} pathOptions={{ color: "#111", weight: 2, dashArray: "4 6", opacity: 0.5 }} />}
        <Fit pin={pin} me={draggable ? null : me} />
      </MapContainer>
    </div>
  );
}
