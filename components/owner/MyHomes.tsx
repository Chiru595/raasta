"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { savedHomes, type SavedHome } from "@/lib/client/owner";

/** Homes set up on this phone: one tap back to the private dashboard. */
export default function MyHomes() {
  const [homes, setHomes] = useState<SavedHome[]>([]);
  useEffect(() => setHomes(savedHomes()), []);
  if (!homes.length) return null;
  return (
    <section className="flex flex-col gap-2" aria-label="Your Raasta">
      <h2 className="eyebrow">Your Raasta</h2>
      {homes.slice(0, 3).map((h) => (
        <Link
          key={h.id}
          href={`/owner/${h.id}?k=${encodeURIComponent(h.key)}`}
          className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 hover:border-ink/40"
        >
          <span className="truncate font-semibold">{h.label}</span>
          <span className="shrink-0 text-sm text-muted">Open dashboard →</span>
        </Link>
      ))}
    </section>
  );
}
