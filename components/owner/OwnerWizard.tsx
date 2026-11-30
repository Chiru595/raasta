"use client";

import { useState } from "react";
import { LANGS, type LangCode } from "@/lib/languages";

/** Voice-first setup wizard. Step 2: language choice + layout; voice capture lands in step 5. */
export default function OwnerWizard() {
  const [lang, setLang] = useState<LangCode>("kn-IN");
  return (
    <div className="flex flex-col gap-6 pt-2">
      <div>
        <p className="eyebrow">Step 1 of 4 · Route</p>
        <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-tight">
          Tell us how to reach your home from the nearest main road.
        </h1>
        <p className="mt-2 text-muted">Speak naturally, in any language. Mention landmarks, turns and your gate, floor and flat.</p>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Your language</span>
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value as LangCode)}
          className="h-12 rounded-xl border border-line bg-white px-3 text-base"
        >
          {LANGS.map((l) => (
            <option key={l.code} value={l.code}>
              {l.native} · {l.name}
            </option>
          ))}
        </select>
      </label>

      <div className="flex flex-col items-center gap-4 py-6">
        <button
          disabled
          className="flex aspect-square w-[min(60vw,240px)] items-center justify-center rounded-full bg-ink text-white"
          aria-label="Start recording"
        >
          <svg viewBox="0 0 24 24" className="h-16 w-16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" strokeLinecap="round" />
          </svg>
        </button>
        <p className="text-sm text-muted">Tap to start · tap again to stop · up to 2 minutes</p>
      </div>
    </div>
  );
}
