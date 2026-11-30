"use client";
// Leaflet + OpenStreetMap (no key). Imported with next/dynamic({ ssr: false }) so Leaflet
// only ever loads in the browser.
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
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

function Fit({ pin, me }: { pin: LatLng | null; me: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (pin && me) map.fitBounds(L.latLngBounds([pin, me]).pad(0.35), { maxZoom: 17, animate: true });
    else if (pin) map.setView(pin, 16);
    else if (me) map.setView(me, 16);
  }, [map, pin?.lat, pin?.lng, me?.lat, me?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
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
