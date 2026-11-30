"use client";

import { useEffect, useState } from "react";
import { bearingDeg, compass, distanceM, type LatLng } from "@/lib/geo";

export type GeoStatus = "pending" | "on" | "denied" | "unavailable";

/** Live position with distance and compass bearing to a target pin. */
export function useGeo(target: LatLng | null, enabled = true) {
  const [me, setMe] = useState<LatLng | null>(null);
  const [status, setStatus] = useState<GeoStatus>("pending");

  useEffect(() => {
    if (!enabled) return;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unavailable");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setMe({ lat: p.coords.latitude, lng: p.coords.longitude });
        setStatus("on");
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unavailable"),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [enabled]);

  const distance = me && target ? distanceM(me, target) : null;
  const bearing = me && target ? compass(bearingDeg(me, target)) : null;
  return { me, status, distance, bearing };
}
