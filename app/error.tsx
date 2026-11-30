"use client";

import Link from "next/link";
import { useEffect } from "react";

/** Friendly error screen. Never shows a stack trace to visitors. */
export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => {
    console.error("[raasta] page error:", error.message);
  }, [error]);
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-3 px-4">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="text-2xl font-bold tracking-tight">कुछ गड़बड़ हुई। Something went wrong.</h1>
      <p className="text-muted">Please try again. If you were following directions, the steps saved on this phone still work.</p>
      <div className="mt-2 flex gap-2">
        <button className="btn-primary" onClick={reset}>Try again</button>
        <Link href="/" className="btn-secondary">Home</Link>
      </div>
    </div>
  );
}
