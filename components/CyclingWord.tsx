"use client";
import { useEffect, useState } from "react";

const WORDS = ["रास्ता", "ದಾರಿ", "রাস্তা", "வழி", "దారి", "मार्ग", "വഴി", "રસ્તો", "ରାସ୍ତା", "ਰਸਤਾ"];

/** "<word> · 11 Indian languages": the word cycles with a fade; static for reduced motion. */
export default function CyclingWord() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setI((n) => (n + 1) % WORDS.length), 1800);
    return () => clearInterval(id);
  }, []);
  return (
    <p className="flex items-center gap-3 text-xl font-semibold text-accent">
      <span key={i} className="inline-block min-w-[4.5rem] motion-safe:animate-fadein" aria-hidden>
        {WORDS[i]}
      </span>
      <span className="h-5 w-px bg-line" aria-hidden />
      <span className="text-base font-medium text-ink-soft">11 Indian languages</span>
    </p>
  );
}
