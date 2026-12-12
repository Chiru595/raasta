"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { savedOwnerKey } from "@/lib/client/owner";

/**
 * Shown when /owner/<id> is opened without the private owner key. If this phone created the
 * home (the key is remembered locally), reopen the dashboard with it; otherwise explain.
 */
export default function OwnerLocked({ id }: { id: string }) {
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const key = savedOwnerKey(id);
    // Retry once with the remembered key; if that key was already tried, stop (no redirect loop).
    if (key && new URLSearchParams(window.location.search).get("k") !== key) {
      window.location.replace(`/owner/${id}?k=${encodeURIComponent(key)}`);
    } else setChecking(false);
  }, [id]);

  if (checking) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-line border-t-ink" aria-hidden />
      </div>
    );
  }

  return (
    <main className="flex min-h-[60vh] flex-col justify-center gap-3">
      <p className="eyebrow">Private dashboard</p>
      <h1 className="text-2xl font-bold tracking-tight">This is the owner&apos;s dashboard.</h1>
      <p className="text-muted">
        Visitor messages and the visitor log are private. Open the dashboard from the owner link you saved when you set up this
        Raasta, on the phone you used to set it up.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href={`/r/${id}`} className="btn-primary">
          Open the visitor directions
        </Link>
        <Link href="/" className="btn-secondary">
          Home
        </Link>
      </div>
    </main>
  );
}
