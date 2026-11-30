"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { PublicHome } from "@/lib/types";
import { LANGS, langInfo, type LangCode } from "@/lib/languages";
import { t } from "@/lib/i18n";
import { speakBrowser, stopSpeaking } from "@/lib/client/speech";
import { BrandMark } from "@/components/Brand";

interface Props {
  home: PublicHome;
  emergency: boolean;
  initialLang?: LangCode | null;
}

export default function VisitorApp({ home, emergency, initialLang }: Props) {
  const [lang, setLang] = useState<LangCode | null>(initialLang ?? (emergency ? "hi-IN" : null));
  const [idx, setIdx] = useState(0);
  const [picking, setPicking] = useState(false);
  const owner = home.ownerLang;
  const total = home.steps.length;
  const step = home.steps[idx];

  const textFor = useCallback(
    (loc: Partial<Record<LangCode, string>>, l: LangCode) => loc[l] ?? loc["en-IN"] ?? loc[owner] ?? "",
    [owner],
  );

  const speakStep = useCallback(
    (i: number, l: LangCode) => {
      const s = home.steps[i];
      if (!s) return Promise.resolve();
      return speakBrowser(`${t(l, "step")} ${s.step_no}. ${textFor(s.text, l)}`, l);
    },
    [home.steps, textFor],
  );

  // Speak the current step whenever it (or the language) changes.
  useEffect(() => {
    if (!lang) return;
    speakStep(idx, lang);
    return () => stopSpeaking();
  }, [idx, lang, speakStep]);

  const doorLine = useMemo(
    () => [home.door.gate, home.door.floor, home.door.flat && `Flat ${home.door.flat}`].filter(Boolean).join(" · "),
    [home.door],
  );

  if (!lang || picking) {
    return (
      <LanguagePicker
        current={lang}
        onPick={(l) => {
          setLang(l);
          setPicking(false);
        }}
      />
    );
  }

  const ownerText = step.text[owner] ?? "";
  const visitorText = textFor(step.text, lang);

  return (
    <div className={`min-h-screen ${emergency ? "bg-danger-soft" : ""}`}>
      <header
        className={`sticky top-0 z-10 border-b ${emergency ? "border-danger bg-danger text-white" : "border-line bg-white/90 backdrop-blur"}`}
      >
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-6 w-6" />
            <span className="text-sm font-semibold">{emergency ? t(lang, "emergency") : "Raasta"}</span>
          </div>
          <button
            onClick={() => setPicking(true)}
            className={`rounded-full border px-3 py-1 text-sm font-medium ${emergency ? "border-white/40" : "border-line"}`}
            aria-label="Change language"
          >
            {langInfo(lang).native}
          </button>
        </div>
      </header>

      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pb-10 pt-4">
        <div>
          <p className="text-sm text-muted">{home.label}</p>
          {doorLine && <p className="font-semibold">{doorLine}</p>}
        </div>

        {emergency && home.door.notes && (
          <div className="rounded-2xl border border-danger/30 bg-white p-4">
            <p className="text-lg font-bold text-danger-ink">
              {home.door.floor}
              {home.door.flat && ` · Flat ${home.door.flat}`}
            </p>
            <p className="text-[15px] text-ink-soft">{home.door.notes}</p>
          </div>
        )}

        {/* Step card */}
        <section className="panel overflow-hidden" aria-live="polite">
          <div className="flex gap-1 px-5 pt-5" aria-hidden>
            {home.steps.map((s, i) => (
              <span key={s.step_no} className={`h-1 flex-1 rounded-full ${i <= idx ? (emergency ? "bg-danger" : "bg-accent") : "bg-line"}`} />
            ))}
          </div>
          <div className="px-5 pb-5 pt-4">
            <p className="eyebrow">
              {t(lang, "step")} {step.step_no} / {total}
            </p>
            <p className="mt-2 text-[26px] font-semibold leading-snug tracking-tight">{visitorText}</p>
            {lang !== owner && ownerText && (
              <div className="mt-4 border-t border-line pt-3">
                <p className="text-xs text-muted">{t(lang, "ownerSaid")}</p>
                <p className="mt-0.5 text-[15px] text-ink-soft">{ownerText}</p>
              </div>
            )}
          </div>
        </section>

        <div className="grid grid-cols-[auto_1fr_1.4fr] gap-2">
          <button className="btn-secondary px-4" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0} aria-label={t(lang, "back")}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button className="btn-secondary" onClick={() => speakStep(idx, lang)}>
            {t(lang, "repeat")}
          </button>
          <button
            className={emergency ? "btn-danger" : "btn-primary"}
            onClick={() => setIdx((i) => Math.min(total - 1, i + 1))}
            disabled={idx === total - 1}
          >
            {t(lang, "next")}
          </button>
        </div>

        <button className="text-sm font-medium text-muted underline underline-offset-4" onClick={() => speakBrowser(ownerText, owner)}>
          {t(lang, "hearOwner")}
        </button>

        {!emergency && home.rules.length > 0 && (
          <section className="panel panel-pad">
            <h2 className="eyebrow">{t(lang, "houseRules")}</h2>
            <ul className="mt-3 flex flex-col gap-2.5">
              {home.rules.map((r) => (
                <li key={r.id} className="text-[16px] leading-snug">
                  {r.important && (
                    <span className="mr-2 rounded-md bg-danger-soft px-1.5 py-0.5 align-middle text-xs font-semibold text-danger-ink">
                      {t(lang, "important")}
                    </span>
                  )}
                  {textFor(r.text, lang)}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

function LanguagePicker({ current, onPick }: { current: LangCode | null; onPick: (l: LangCode) => void }) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-37px)] max-w-md flex-col px-4">
      <header className="flex h-16 items-center gap-2.5">
        <BrandMark />
        <span className="font-semibold">Raasta</span>
      </header>
      <main className="flex flex-1 flex-col gap-6 pb-10 pt-4">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight">{t("hi-IN", "chooseLang")}</h1>
          <p className="mt-1 text-lg text-muted">{t("en-IN", "chooseLang")}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => onPick(l.code)}
              className={`flex h-16 flex-col items-start justify-center rounded-xl border px-4 text-left transition-colors ${
                current === l.code ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"
              }`}
            >
              <span className="text-[17px] font-semibold leading-tight">{l.native}</span>
              <span className={`text-xs ${current === l.code ? "text-white/70" : "text-muted"}`}>{l.name}</span>
            </button>
          ))}
        </div>
      </main>
    </div>
  );
}
