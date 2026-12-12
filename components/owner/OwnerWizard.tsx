"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LANGS, langInfo, resolveLang, type LangCode } from "@/lib/languages";
import { matchCommand, t } from "@/lib/i18n";
import type { Door, Rule, Step, VisitorTag } from "@/lib/types";
import { postJSON } from "@/lib/client/api";
import { rememberHome } from "@/lib/client/owner";
import { playClip, say, sayAll, stopAll } from "@/lib/client/voice";
import MicButton from "@/components/MicButton";
import { useMic } from "@/components/useMic";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="h-72 animate-pulse rounded-2xl border border-line bg-white" />,
});

type Stage = "lang" | "route" | "review" | "pin" | "rules" | "details" | "saving";
const STAGES: Stage[] = ["route", "review", "pin", "rules", "details"];
const STAGE_LABEL: Record<Stage, string> = {
  lang: "Language",
  route: "Route",
  review: "Check",
  pin: "Map pin",
  rules: "House rules",
  details: "Door",
  saving: "Saving",
};
const TAGS: { id: VisitorTag; label: string }[] = [
  { id: "all", label: "Everyone" },
  { id: "delivery", label: "Delivery" },
  { id: "house_help", label: "House help" },
];
const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 };

/** Numbers that matter (cross, floor, flat, house no.) are read digit by digit: "204" -> "2 0 4". */
export function spokenDigits(text: string): string {
  return text
    .replace(/(\d{2,})(?=\s*(?:st|nd|rd|th)?\s*(?:cross|main|floor|ಕ್ರಾಸ್|क्रॉस|ক্রস))/gi, (n) => n.split("").join(" "))
    .replace(/((?:flat|no\.?|number|house|ಫ್ಲಾಟ್|ನಂಬರ್|फ्लैट|नंबर|ফ্ল্যাট|নম্বর)\s*[:#]?\s*)(\d{2,})/gi, (_, p, n) => p + n.split("").join(" "));
}

export default function OwnerWizard() {
  const router = useRouter();
  const mic = useMic();
  const [stage, setStage] = useState<Stage>("lang");
  const [lang, setLang] = useState<LangCode>("hi-IN");
  const [transcript, setTranscript] = useState("");
  const [audio, setAudio] = useState<{ file?: string; duration: number } | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [door, setDoor] = useState<Door>({ gate: "", floor: "", flat: "", notes: "" });
  const [changed, setChanged] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [rules, setRules] = useState<Rule[]>([]);
  const [name, setName] = useState("");
  const [label, setLabel] = useState("");
  const [note, setNote] = useState<{ text: string; tone: "info" | "warn" } | null>(null);
  const [fails, setFails] = useState(0);
  const listeningForConfirm = useRef(false);

  const prompt = useCallback(
    (key: Parameters<typeof t>[1], vars?: Record<string, string>) => {
      const text = t(lang, key, vars);
      setNote({ text, tone: "info" });
      return say(text, lang);
    },
    [lang],
  );

  const fail = useCallback(
    async (kind: string) => {
      setFails((f) => f + 1);
      const key = kind === "silence" ? "tapMic" : kind === "denied" ? "micBlocked" : "noise";
      setNote({ text: t(lang, key), tone: "warn" });
      if (kind !== "denied") await say(t(lang, key), lang);
    },
    [lang],
  );

  // ---------------------------------------------------------------- stage: language
  const pickLanguage = (l: LangCode) => {
    setLang(l);
    setStage("route");
    setNote(null);
    say(t(l, "oRoute"), l);
  };

  // ---------------------------------------------------------------- stage: route
  const recordRoute = async () => {
    setNote(null);
    // Tap to start, tap to stop, up to 2 minutes. No auto-stop on pauses: owners think while talking.
    const r = await mic.listen({ context: "route", keep: true, maxMs: 120000, silenceStopMs: 0, noSpeechTimeoutMs: 8000 });
    if (r.kind !== "ok") return fail(r.kind);
    setFails(0);
    const detected = r.lang ? resolveLang(r.lang).code : lang;
    if (detected !== lang) setLang(detected);
    setTranscript(r.transcript);
    setAudio({ file: r.audio, duration: r.durationSec });
    setNote({ text: t(detected, "thinking"), tone: "info" });
    const p = await postJSON<{ draft: { steps: Step[]; door: Door } }>(
      "/api/route/parse",
      { transcript: r.transcript, lang: detected, audio: r.audio, durationSec: r.durationSec },
      60000,
    );
    if (!p.ok) {
      setNote({ text: t(detected, "error"), tone: "warn" });
      return;
    }
    setSteps(p.draft.steps);
    setDoor((d) => ({ ...d, ...p.draft.door }));
    setStage("review");
    readBack(p.draft.steps, p.draft.door, detected);
  };

  // ---------------------------------------------------------------- stage: review (read-back)
  const stepText = (s: Step, l: LangCode) => s.text[l] ?? s.text["en-IN"] ?? "";

  const readBack = async (list: Step[], d: Door, l: LangCode) => {
    const lines = [
      { text: t(l, "oReadback", { n: String(list.length) }), lang: l },
      ...list.map((s) => ({ text: spokenDigits(`${t(l, "step")} ${s.step_no}. ${stepText(s, l)}`), lang: l })),
    ];
    const doorBits = [d.floor, d.flat && `flat ${d.flat}`].filter(Boolean).join(", ");
    if (doorBits) lines.push({ text: spokenDigits(doorBits), lang: "en-IN" as LangCode });
    lines.push({ text: t(l, "oConfirm"), lang: l });
    setNote({ text: `${t(l, "oReadback", { n: String(list.length) })} ${t(l, "oConfirm")}`, tone: "info" });
    const finished = await sayAll(lines);
    if (finished) listenForConfirm(list, d, l);
  };

  const listenForConfirm = async (list: Step[], d: Door, l: LangCode) => {
    if (listeningForConfirm.current) return;
    listeningForConfirm.current = true;
    const r = await mic.listen({ context: "edit", lang: l, maxMs: 20000, silenceStopMs: 1500, noSpeechTimeoutMs: 8000 });
    listeningForConfirm.current = false;
    if (r.kind === "silence") {
      setNote({ text: t(l, "tapMic"), tone: "info" });
      return;
    }
    if (r.kind !== "ok") return fail(r.kind);
    await handleReviewUtterance(r.transcript, list, d, l);
  };

  const handleReviewUtterance = async (text: string, list: Step[], d: Door, l: LangCode) => {
    const words = text.split(/\s+/).length;
    if (words <= 4 && matchCommand(text, ["yes"]) === "yes") return confirmRoute();
    setNote({ text: `“${text}”`, tone: "info" });
    const r = await postJSON<{ draft: { steps: Step[]; door: Door }; changed: number | null }>("/api/route/edit", {
      draft: { steps: list, door: d },
      instruction: text,
      lang: l,
    });
    if (!r.ok || r.changed === null) {
      setNote({ text: t(l, "oConfirm"), tone: "warn" });
      if (await sayAll([{ text: t(l, "oConfirm"), lang: l }])) listenForConfirm(list, d, l);
      return;
    }
    setSteps(r.draft.steps);
    setDoor(r.draft.door);
    setChanged(r.changed);
    const s = r.draft.steps.find((x) => x.step_no === r.changed);
    const lines = [
      { text: t(l, "oChanged", { n: String(r.changed) }), lang: l },
      ...(s ? [{ text: spokenDigits(`${t(l, "step")} ${s.step_no}. ${stepText(s, l)}`), lang: l }] : []),
      { text: t(l, "oConfirm"), lang: l },
    ];
    const finished = await sayAll(lines);
    if (finished) listenForConfirm(r.draft.steps, r.draft.door, l);
  };

  const confirmRoute = () => {
    stopAll();
    mic.cancel();
    setChanged(null);
    setEditing(null);
    setStage("pin");
    setNote(null);
    say(t(lang, "oPin"), lang);
    locate();
  };

  // ---------------------------------------------------------------- stage: pin
  const locate = () => {
    if (!navigator.geolocation) {
      setPin((p) => p ?? DEFAULT_CENTER);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setPin({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocating(false);
      },
      () => {
        setPin((p) => p ?? DEFAULT_CENTER);
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  // ---------------------------------------------------------------- stage: rules
  const goRules = () => {
    setStage("rules");
    setNote(null);
    say(t(lang, "oRules"), lang);
  };

  const recordRules = async () => {
    const r = await mic.listen({ context: "rules", keep: true, maxMs: 90000, silenceStopMs: 0, noSpeechTimeoutMs: 8000 });
    if (r.kind !== "ok") return fail(r.kind);
    const l = r.lang ? resolveLang(r.lang).code : lang;
    setNote({ text: t(l, "thinking"), tone: "info" });
    const p = await postJSON<{ rules: Rule[] }>("/api/rules/parse", { transcript: r.transcript, lang: l, audio: r.audio }, 60000);
    if (!p.ok) return setNote({ text: t(lang, "error"), tone: "warn" });
    setRules((old) => [...old, ...p.rules]);
    setNote(null);
    await sayAll(p.rules.map((x) => ({ text: x.text[l] ?? x.text["en-IN"] ?? "", lang: l })));
  };

  // ---------------------------------------------------------------- save
  const save = async () => {
    setStage("saving");
    const r = await postJSON<{ id: string; ownerKey: string }>("/api/homes", {
      ownerName: name.trim(),
      label: label.trim() || (name.trim() ? `${name.trim()}'s home` : ""),
      ownerLang: lang,
      pin,
      steps,
      door,
      rules,
    });
    if (!r.ok) {
      setStage("details");
      setNote({ text: "Couldn't save. Check your connection and try again.", tone: "warn" });
      return;
    }
    rememberHome({ id: r.id, key: r.ownerKey, label: label.trim() || name.trim() || "My home" });
    await say(t(lang, "oSaved"), lang);
    router.push(`/owner/${r.id}?k=${encodeURIComponent(r.ownerKey)}&new=1`);
  };

  useEffect(() => () => stopAll(), []);

  // ---------------------------------------------------------------- render
  const stageIndex = STAGES.indexOf(stage);

  return (
    <div className="flex flex-col gap-5 pt-2">
      {stage !== "lang" && stage !== "saving" && (
        <div className="flex items-center gap-1.5" aria-label={`Step ${stageIndex + 1} of ${STAGES.length}`}>
          {STAGES.map((s, i) => (
            <span key={s} className={`h-1 flex-1 rounded-full ${i <= stageIndex ? "bg-ink" : "bg-line"}`} />
          ))}
        </div>
      )}

      {stage === "lang" && (
        <>
          <div>
            <p className="eyebrow">Set up your Raasta</p>
            <h1 className="mt-2 text-[26px] font-bold leading-tight tracking-tight">Which language will you speak in?</h1>
            <p className="mt-2 text-muted">Your visitors will hear the route in their own language either way.</p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {LANGS.map((l) => (
              <button
                key={l.code}
                onClick={() => pickLanguage(l.code)}
                className="flex h-16 flex-col items-start justify-center rounded-xl border border-line bg-white px-4 text-left hover:border-ink/40"
              >
                <span className="text-[17px] font-semibold leading-tight">{l.native}</span>
                <span className="text-xs text-muted">{l.name}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {stage !== "lang" && stage !== "saving" && (
        <div>
          <p className="eyebrow">
            {stageIndex + 1} / {STAGES.length} · {STAGE_LABEL[stage]}
          </p>
        </div>
      )}

      {stage === "route" && (
        <>
          <h1 className="text-[26px] font-bold leading-tight tracking-tight">{t(lang, "oRoute")}</h1>
          {lang !== "en-IN" && <p className="-mt-3 text-muted">{t("en-IN", "oRoute")}</p>}
          <div className="flex flex-col items-center gap-4 py-4">
            <MicButton size="xl" state={mic.state} level={mic.level} onStart={recordRoute} onStop={mic.stop} label="Record directions" />
            <p className="text-center text-sm text-muted">
              {mic.state === "listening"
                ? "Listening… tap again when you're done"
                : mic.state === "thinking"
                  ? "Understanding your directions…"
                  : "Tap to start · tap again to stop · up to 2 minutes"}
            </p>
          </div>
          <ul className="rounded-xl bg-white p-4 text-sm text-muted ring-1 ring-line">
            <li>• Start from the nearest main road</li>
            <li>• Mention landmarks: temple, shop, bus stop, cross number</li>
            <li>• End with your gate, floor, flat and lift</li>
          </ul>
          {fails >= 2 && (
            <button
              className="text-sm font-medium underline"
              onClick={() => {
                setSteps([{ step_no: 1, landmark: "", action: "", distance_hint: "", text: { [lang]: "" } }]);
                setEditing(0);
                setStage("review");
              }}
            >
              Type the steps instead
            </button>
          )}
        </>
      )}

      {stage === "review" && (
        <>
          <h1 className="text-[24px] font-bold leading-tight tracking-tight">{t(lang, "oReadback", { n: String(steps.length) })}</h1>
          {transcript && (
            <details className="rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-line">
              <summary className="cursor-pointer font-medium">What you said</summary>
              <p className="mt-2 text-muted">{transcript}</p>
            </details>
          )}
          <ol className="flex flex-col gap-2">
            {steps.map((s, i) => (
              <li
                key={i}
                className={`rounded-xl bg-white p-4 ring-1 transition-colors ${changed === s.step_no ? "ring-2 ring-accent" : "ring-line"}`}
              >
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                    {s.step_no}
                  </span>
                  <div className="min-w-0 flex-1">
                    {editing === i ? (
                      <textarea
                        autoFocus
                        className="w-full rounded-lg border border-line p-2 text-[16px]"
                        rows={2}
                        defaultValue={stepText(s, lang)}
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          // Keep the English version only if the text didn't change: a stale English
                          // pivot would be translated for visitors instead of the corrected words.
                          // The server fills in a fresh English version on save.
                          setSteps((list) =>
                            list.map((x, j) =>
                              j !== i || v === stepText(x, lang).trim()
                                ? x
                                : { ...x, text: { [lang]: v }, quote: undefined, audio: undefined, audioStart: undefined, audioEnd: undefined },
                            ),
                          );
                          setEditing(null);
                        }}
                      />
                    ) : (
                      <p className="text-[16px] leading-snug">{stepText(s, lang)}</p>
                    )}
                    {lang !== "en-IN" && s.text["en-IN"] && editing !== i && <p className="mt-0.5 text-sm text-muted">{s.text["en-IN"]}</p>}
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button className="btn-secondary btn-sm min-h-[44px]" onClick={() => setEditing(i)}>Edit</button>
                      {s.audio && (
                        <button className="btn-secondary btn-sm min-h-[44px]" onClick={() => playClip(`/api/audio/${s.audio}`, s.audioStart, s.audioEnd)}>
                          Play my voice
                        </button>
                      )}
                      <button
                        className="btn-secondary btn-sm min-h-[44px] text-danger hover:text-danger-ink"
                        onClick={() => setSteps((list) => list.filter((_, j) => j !== i).map((x, j) => ({ ...x, step_no: j + 1 })))}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <button
            className="text-left text-sm font-medium text-muted hover:text-ink"
            onClick={() => {
              setSteps((list) => [...list, { step_no: list.length + 1, landmark: "", action: "", distance_hint: "", text: { [lang]: "" } }]);
              setEditing(steps.length);
            }}
          >
            + Add a step
          </button>

          <div className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-line">
            <MicButton
              size="md"
              state={mic.state}
              level={mic.level}
              onStart={() => listenForConfirm(steps, door, lang)}
              onStop={mic.stop}
              label="Say correct or a change"
            />
            <div className="min-w-0 text-sm">
              <p className="font-medium">{mic.state === "listening" ? t(lang, "listening") : t(lang, "oConfirm")}</p>
              <p className="text-muted">e.g. “change step 3 to second cross”</p>
            </div>
          </div>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <button className="btn-accent" onClick={confirmRoute} disabled={steps.length === 0 || steps.some((s) => !stepText(s, lang).trim())}>
              Correct
            </button>
            <button
              className="btn-secondary"
              onClick={() => {
                stopAll();
                mic.cancel();
                setStage("route");
              }}
            >
              Record again
            </button>
          </div>
        </>
      )}

      {stage === "pin" && (
        <>
          <h1 className="text-[24px] font-bold leading-tight tracking-tight">{t(lang, "oPin")}</h1>
          {lang !== "en-IN" && <p className="-mt-3 text-muted">{t("en-IN", "oPin")}</p>}
          {pin ? (
            <MapView pin={pin} draggable onPinChange={setPin} className="h-72" />
          ) : (
            <div className="flex h-72 items-center justify-center rounded-2xl border border-line bg-white text-muted">Finding you…</div>
          )}
          <div className="flex items-center justify-between text-sm">
            <span className="font-mono text-muted">{pin ? `${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}` : ""}</span>
            <button className="font-semibold underline underline-offset-4" onClick={locate} disabled={locating}>
              {locating ? "Locating…" : "Use my location"}
            </button>
          </div>
          <button className="btn-primary" onClick={goRules} disabled={!pin}>
            Pin is at my gate
          </button>
        </>
      )}

      {stage === "rules" && (
        <>
          <h1 className="text-[24px] font-bold leading-tight tracking-tight">{t(lang, "oRules")}</h1>
          <p className="-mt-3 text-muted">
            Say &ldquo;this is important&rdquo; after a rule to have visitors confirm it. Example: &ldquo;Give parcels to the guard, this is important.&rdquo;
          </p>
          <div className="flex flex-col items-center gap-3 py-2">
            <MicButton size="lg" state={mic.state} level={mic.level} onStart={recordRules} onStop={mic.stop} label="Record house rules" />
            <p className="text-sm text-muted">
              {mic.state === "listening" ? "Listening… tap again when you're done" : mic.state === "thinking" ? "Understanding…" : "Tap to speak your rules"}
            </p>
          </div>
          {rules.length > 0 && (
            <ul className="flex flex-col gap-2">
              {rules.map((r, i) => (
                <li key={r.id} className="rounded-xl bg-white p-4 ring-1 ring-line">
                  <p className="text-[16px] leading-snug">{r.text[lang] ?? r.text["en-IN"]}</p>
                  {lang !== "en-IN" && r.text["en-IN"] && <p className="mt-0.5 text-sm text-muted">{r.text["en-IN"]}</p>}
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setRules((l) => l.map((x, j) => (j === i ? { ...x, important: !x.important } : x)))}
                      className={`rounded-md px-2 py-1 text-xs font-semibold ${r.important ? "bg-danger-soft text-danger-ink" : "bg-canvas text-muted"}`}
                      aria-pressed={r.important}
                    >
                      {r.important ? "Important" : "Mark important"}
                    </button>
                    {TAGS.map((tag) => {
                      const on = r.tags.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          aria-pressed={on}
                          onClick={() =>
                            setRules((l) =>
                              l.map((x, j) =>
                                j === i
                                  ? { ...x, tags: on ? (x.tags.filter((y) => y !== tag.id).length ? x.tags.filter((y) => y !== tag.id) : ["all"]) : [...x.tags.filter((y) => y !== "all" || tag.id === "all"), tag.id].filter((v, k, a) => a.indexOf(v) === k) }
                                  : x,
                              ),
                            )
                          }
                          className={`rounded-md px-2 py-1 text-xs font-medium ${on ? "bg-ink text-white" : "bg-canvas text-muted"}`}
                        >
                          {tag.label}
                        </button>
                      );
                    })}
                    <button className="ml-auto text-xs font-semibold text-muted hover:text-danger" onClick={() => setRules((l) => l.filter((_, j) => j !== i))}>
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <button className="btn-primary" onClick={() => { stopAll(); setStage("details"); setNote(null); }}>
            {rules.length ? "Continue" : "Skip, no rules"}
          </button>
        </>
      )}

      {stage === "details" && (
        <>
          <h1 className="text-[24px] font-bold leading-tight tracking-tight">Last check: your door</h1>
          <div className="flex flex-col gap-3">
            <Field label="Your name" value={name} onChange={setName} placeholder="Lakshmi" />
            <Field label="Home label" value={label} onChange={setLabel} placeholder="Lakshmi's home, Jayanagar" />
            <div className="grid grid-cols-2 gap-3">
              <Field label="Floor" value={door.floor} onChange={(v) => setDoor({ ...door, floor: v })} placeholder="2nd floor" />
              <Field label="Flat" value={door.flat} onChange={(v) => setDoor({ ...door, flat: v })} placeholder="204" />
            </div>
            <Field label="Gate" value={door.gate} onChange={(v) => setDoor({ ...door, gate: v })} placeholder="Blue gate, No. 42" />
            <Field label="Notes" value={door.notes} onChange={(v) => setDoor({ ...door, notes: v })} placeholder="Lift on the left after the gate" />
          </div>
          <button className="btn-primary h-14 text-[17px]" onClick={save}>
            Save and get my link
          </button>
        </>
      )}

      {stage === "saving" && (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3">
          <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-line border-t-ink" aria-hidden />
          <p className="text-muted">Saving your Raasta…</p>
        </div>
      )}

      {note && stage !== "lang" && stage !== "saving" && (
        <p className={`rounded-xl px-4 py-3 text-[15px] ${note.tone === "warn" ? "bg-amber-50 text-amber-900 ring-1 ring-amber-200" : "bg-white text-ink-soft ring-1 ring-line"}`} aria-live="polite">
          {note.text}
        </p>
      )}

      {stage !== "lang" && stage !== "saving" && (
        <p className="text-center text-xs text-muted">Speaking in {langInfo(lang).name}</p>
      )}
    </div>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-12 rounded-xl border border-line bg-white px-3 text-base outline-none focus:border-ink"
      />
    </label>
  );
}
