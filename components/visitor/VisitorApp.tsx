"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PublicHome, RelayMessage, Localized } from "@/lib/types";
import { LANGS, langInfo, languageNamedIn, resolveLang, type LangCode } from "@/lib/languages";
import { askOwnerReply, matchCommand, t, type PhraseKey } from "@/lib/i18n";
import { formatDistance } from "@/lib/geo";
import { getJSON, postJSON, visitorId as getVisitorId } from "@/lib/client/api";
import { playClip, prefetch, say, stopAll } from "@/lib/client/voice";
import { BrandMark } from "@/components/Brand";
import MicButton from "@/components/MicButton";
import { useMic, type ListenResult } from "@/components/useMic";
import { useGeo } from "@/components/useGeo";
import TalkSheet from "./TalkSheet";

const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => <div className="h-56 animate-pulse rounded-2xl border border-line bg-white" />,
});

type Phase = "lang" | "confirm" | "start" | "loading" | "route" | "arrival" | "done";
type Pending =
  | null
  | { kind: "askOwner"; question: string; audio?: string }
  | { kind: "clarify"; options: [string, string] }
  | { kind: "landmark" };
interface Caption {
  main: string;
  sub?: string;
  tone?: "info" | "answer" | "warn" | "owner" | "you";
}

const ARRIVE_M = 50;
const FAR_M = 120;
const NEAR_M = 200;

interface Props {
  home: PublicHome;
  emergency: boolean;
  initialLang?: LangCode | null;
}

export default function VisitorApp({ home: initialHome, emergency, initialLang }: Props) {
  const [home, setHome] = useState<PublicHome>(initialHome);
  const [lang, setLang] = useState<LangCode | null>(initialLang ?? null);
  const [phase, setPhase] = useState<Phase>(initialLang ? "start" : "lang");
  const [picking, setPicking] = useState(false);
  const [idx, setIdx] = useState(0);
  const [caption, setCaption] = useState<Caption | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [failures, setFailures] = useState(0);
  const [micBlocked, setMicBlocked] = useState(false);
  const [fallbackNote, setFallbackNote] = useState<string | null>(null);
  const [talkOpen, setTalkOpen] = useState(false);
  const [thread, setThread] = useState<RelayMessage[]>([]);
  const [waitingOwner, setWaitingOwner] = useState(false);
  const [online, setOnline] = useState(true);
  const [ruleIdx, setRuleIdx] = useState(-1);
  const [ruleStatus, setRuleStatus] = useState<Record<string, "understood" | "not_confirmed">>({});
  const [autoplaying, setAutoplaying] = useState(false);
  const [vid, setVid] = useState("");

  const mic = useMic();
  const owner = home.ownerLang;
  const total = home.steps.length;
  const step = home.steps[idx];
  const L = lang ?? "hi-IN";
  const geo = useGeo(home.pin, phase === "route" || phase === "arrival");
  const arrivedRef = useRef(false);
  const playRun = useRef(0);
  const heardIds = useRef<Set<string>>(new Set());
  const lastLocPost = useRef(0);
  const gpsAsked = useRef(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  // Auto-arrival needs the visitor to have been away first: a home pinned where the visitor
  // already stands (e.g. testing at the owner's door) must not skip the whole route.
  const wasFar = useRef(false);
  // Bumps whenever the language-confirm screen is left, so a pending voice "yes" is ignored.
  const confirmRun = useRef(0);
  // Bumped when the "ask the owner?" offer is answered or replaced, so a stale hands-free listen is ignored.
  const askOwnerRun = useRef(0);
  const handleResultRef = useRef<((r: ListenResult) => void) | null>(null);

  useEffect(() => {
    setVid(getVisitorId());
  }, []);
  useEffect(() => {
    const up = () => setOnline(navigator.onLine);
    up();
    window.addEventListener("online", up);
    window.addEventListener("offline", up);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", up);
    };
  }, []);

  // ------------------------------------------------------------ text helpers
  const loc = useCallback((x: Localized | undefined, l: LangCode) => x?.[l] ?? x?.["en-IN"] ?? x?.[owner] ?? "", [owner]);
  const stepLine = useCallback((i: number, l: LangCode) => {
    const s = home.steps[i];
    return s ? `${t(l, "step")} ${s.step_no}. ${loc(s.text, l)}` : "";
  }, [home.steps, loc]);

  /** Speak a fixed phrase and show it in both the visitor's and the owner's language. */
  const sayPhrase = useCallback(
    (key: PhraseKey, l: LangCode = L, tone: Caption["tone"] = "info", vars?: Record<string, string>) => {
      const main = t(l, key, vars);
      setCaption({ main, sub: owner !== l ? t(owner, key, vars) : undefined, tone });
      return say(main, l);
    },
    [L, owner],
  );

  const log = useCallback(
    (event: "opened" | "arrived" | "rule_check", extra: Record<string, unknown> = {}) => {
      if (!lang || !vid) return;
      postJSON(`/api/homes/${home.id}/log`, { visitorId: vid, visitorLang: lang, mode: emergency ? "emergency" : "normal", event, ...extra });
    },
    [lang, vid, home.id, emergency],
  );

  // ------------------------------------------------------------ language
  const loadLanguage = useCallback(
    async (l: LangCode) => {
      setPhase("loading");
      const key = `raasta:${home.id}:${l}`;
      let h: PublicHome | null = null;
      try {
        const c = localStorage.getItem(key);
        if (c) h = JSON.parse(c);
      } catch {
        /* storage blocked */
      }
      const r = await getJSON<{ home: PublicHome }>(`/api/homes/${home.id}/localize?lang=${l}`, 45000);
      if (r.ok) {
        h = r.home;
        try {
          localStorage.setItem(key, JSON.stringify(h));
        } catch {
          /* quota */
        }
      }
      if (h) setHome(h);
      // Switching language after arriving keeps the arrived screen (door + house rules).
      setPhase(arrivedRef.current ? "done" : "route");
      // Warm the audio cache so the route replays offline.
      const src = h ?? home;
      const lines = [
        ...src.steps.map((s) => `${t(l, "step")} ${s.step_no}. ${loc(s.text, l)}`),
        loc(src.doorText, l),
        ...src.rules.map((r) => loc(r.text, l)),
      ].filter(Boolean);
      prefetch(lines, l);
      return src;
    },
    [home, loc],
  );

  const chooseLanguage = async (l: LangCode, note?: string | null) => {
    confirmRun.current++;
    mic.cancel();
    stopAll();
    setLang(l);
    setPicking(false);
    setFallbackNote(note ?? null);
    setCaption(null);
    const h = await loadLanguage(l);
    if (!started.current) return;
    if (arrivedRef.current) {
      // Already at the door: repeat the door details in the new language.
      const door = h.doorText?.[l] ?? h.doorText?.["en-IN"];
      if (door) say(door, l);
      return;
    }
    // Mid-route switch: re-read the current step in the new language.
    const s = h.steps[idx];
    if (s) say(`${t(l, "step")} ${s.step_no}. ${s.text[l] ?? s.text["en-IN"] ?? ""}`, l);
  };

  /** After "Bangla, okay?": listen for a spoken yes / no / other language, hands-free. */
  const listenConfirm = async (l: LangCode, note: string | null) => {
    const run = confirmRun.current;
    const r = await mic.listen({ context: "confirm", maxMs: 7000, silenceStopMs: 1100, noSpeechTimeoutMs: 6000 });
    if (run !== confirmRun.current) return; // a button was tapped meanwhile
    if (r.kind === "denied") return setMicBlocked(true);
    if (r.kind !== "ok" || !r.transcript) return; // silence or noise: the Yes / No buttons stay
    const words = r.transcript.split(/\s+/).filter(Boolean).length;
    const named = words <= 4 ? languageNamedIn(r.transcript) : null;
    if (named && named !== l) return chooseLanguage(named);
    const yn = words <= 4 ? matchCommand(r.transcript, ["yes", "no"]) : null;
    if (yn === "yes") return chooseLanguage(l, note);
    if (yn === "no") {
      confirmRun.current++;
      setPhase("lang");
      setCaption(null);
    }
  };

  const detectLanguage = async () => {
    const r = await mic.listen({ context: "language", maxMs: 9000, silenceStopMs: 1200 });
    if (r.kind === "denied") {
      setMicBlocked(true);
      return;
    }
    if (r.kind !== "ok" || !r.transcript) {
      const key: PhraseKey = r.kind === "silence" ? "tapMic" : "noise";
      setCaption({ main: t("hi-IN", key), sub: t("en-IN", key), tone: "warn" });
      await say(t("hi-IN", key), "hi-IN");
      return;
    }
    const named = languageNamedIn(r.transcript);
    const resolved = named ? { code: named } : resolveLang(r.detected);
    const note =
      "fellBackFrom" in resolved && resolved.fellBackFrom
        ? t("en-IN", "fallback", { to: langInfo(resolved.code).name, from: resolved.fellBackFrom })
        : null;
    setLang(resolved.code);
    setFallbackNote(note);
    // Emergency: every second counts, so start the route right away (the language can still be changed).
    if (emergency) return chooseLanguage(resolved.code, note);
    setPhase("confirm");
    const run = ++confirmRun.current;
    const confirm = t(resolved.code, "confirmLang", { lang: langInfo(resolved.code).native });
    setCaption({ main: confirm, sub: note ?? undefined, tone: "info" });
    await say(confirm, resolved.code);
    if (run === confirmRun.current) listenConfirm(resolved.code, note);
  };

  // ------------------------------------------------------------ playback
  const speakStep = useCallback(
    (i: number) => {
      if (!lang) return;
      const line = stepLine(i, lang);
      setCaption(null);
      return say(line, lang);
    },
    [lang, stepLine],
  );

  const goTo = useCallback(
    (i: number, speak = true) => {
      playRun.current++;
      setAutoplaying(false);
      const n = Math.max(0, Math.min(total - 1, i));
      setIdx(n);
      if (speak) speakStep(n);
    },
    [total, speakStep],
  );

  /** Emergency: floor and lift first, then every step back to back, no waiting for "next". */
  const autoplayAll = useCallback(async () => {
    if (!lang) return;
    const run = ++playRun.current;
    setAutoplaying(true);
    const door = loc(home.doorText, lang);
    if (door) {
      setCaption({ main: door, sub: owner !== lang ? loc(home.doorText, owner) : undefined, tone: "warn" });
      await say(door, lang);
    }
    setCaption(null);
    for (let i = 0; i < total; i++) {
      if (run !== playRun.current) return;
      setIdx(i);
      await say(stepLine(i, lang), lang);
      await new Promise((r) => setTimeout(r, 350));
    }
    if (run === playRun.current) setAutoplaying(false);
  }, [lang, home.doorText, total, stepLine, loc, owner]);

  // Start playing once the route is ready.
  useEffect(() => {
    if (phase !== "route" || started.current || !lang) return;
    started.current = true;
    log("opened");
    if (emergency) autoplayAll();
    else speakStep(0);
  }, [phase, lang, emergency, autoplayAll, speakStep, log]);

  const hearOwner = () => {
    if (step?.audio) playClip(`/api/audio/${step.audio}`, step.audioStart, step.audioEnd);
    else say(step?.text[owner] ?? "", owner);
  };

  // ------------------------------------------------------------ relay / talk to owner
  const sendToOwner = useCallback(
    async (text: string, kind: "question" | "talk", audio?: string) => {
      if (!lang || !vid) return false;
      const r = await postJSON<{ message: RelayMessage }>(`/api/homes/${home.id}/relay`, {
        visitorId: vid,
        from: "visitor",
        kind,
        lang,
        text,
        audio,
      });
      if (!r.ok) {
        await sayPhrase("error", lang, "warn");
        return false;
      }
      heardIds.current.add(r.message.id);
      setThread((th) => [...th, r.message]);
      setWaitingOwner(true);
      return true;
    },
    [lang, vid, home.id, sayPhrase],
  );

  // Poll every 3 s while a conversation with the owner is open; speak new replies.
  useEffect(() => {
    if (!vid || !lang || (!waitingOwner && !talkOpen)) return;
    let alive = true;
    const tick = async () => {
      if (document.visibilityState === "hidden") return;
      const r = await getJSON<{ messages: RelayMessage[] }>(`/api/homes/${home.id}/relay?visitorId=${vid}`, 8000);
      if (!alive || !r.ok) return;
      setThread(r.messages);
      const fresh = r.messages.filter((m) => m.from === "owner" && !heardIds.current.has(m.id));
      r.messages.forEach((m) => heardIds.current.add(m.id));
      if (fresh.length) {
        const m = fresh[fresh.length - 1];
        setWaitingOwner(false);
        setCaption({ main: m.textVisitor, sub: `${t(lang, "ownerReplied")} · ${m.textOwner}`, tone: "owner" });
        say(m.textVisitor, lang);
      }
    };
    tick();
    const id = setInterval(tick, 3000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [vid, lang, waitingOwner, talkOpen, home.id]);

  // ------------------------------------------------------------ ask by voice
  const ask = useCallback(
    async (text: string, audio?: string, srcLang?: string | null) => {
      if (!lang) return;
      setCaption({ main: text, sub: t(lang, "thinking"), tone: "you" });
      const r = await postJSON<{
        unsure: boolean;
        answer?: string;
        answerEn?: string;
        atStep?: number | null;
        clarify?: string;
        options?: [string, string];
      }>(`/api/homes/${home.id}/ask`, {
        text,
        lang,
        srcLang: srcLang ?? undefined,
        distanceM: geo.distance,
        bearing: geo.bearing,
        currentStep: idx,
      });
      if (!r.ok) {
        setFailures((f) => f + 1);
        await sayPhrase("error", lang, "warn");
        return;
      }
      if (r.clarify && r.options) {
        setPending({ kind: "clarify", options: r.options });
        setCaption({ main: r.clarify, tone: "info" });
        await say(r.clarify, lang);
        return;
      }
      if (r.unsure || !r.answer) {
        setPending({ kind: "askOwner", question: text, audio });
        const run = ++askOwnerRun.current;
        await sayPhrase("unsure", lang, "info");
        if (run !== askOwnerRun.current) return; // a button was tapped meanwhile
        // Hands-free: hear the visitor's "yes" / "no" right away instead of making them tap the mic again.
        const heard = await mic.listen({ context: "confirm", maxMs: 8000, silenceStopMs: 1200, noSpeechTimeoutMs: 6000 });
        if (run !== askOwnerRun.current) return;
        if (heard.kind === "denied") return setMicBlocked(true);
        if (heard.kind !== "ok" || !heard.transcript) return; // silence or noise: the Yes / No buttons stay
        handleResultRef.current?.(heard);
        return;
      }
      setPending(null);
      setFailures(0);
      if (typeof r.atStep === "number") {
        playRun.current++;
        setIdx(Math.min(total - 1, r.atStep + 1));
      }
      setCaption({ main: r.answer, sub: r.answerEn && lang !== "en-IN" ? r.answerEn : undefined, tone: "answer" });
      await say(r.answer, lang);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, home.id, geo.distance, geo.bearing, idx, total, sayPhrase],
  );

  const arriveRef = useRef<() => void>(() => undefined);

  // Words from the route (landmarks, step text in every language). "Reached the temple" names a
  // landmark, so it's a where-now question, not "I've arrived at the door".
  const routeWords = useMemo(() => {
    const all = home.steps.flatMap((s) => [s.landmark, ...Object.values(s.text)]).join(" ").toLowerCase();
    return new Set(all.split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length >= 4));
  }, [home.steps]);
  const mentionsRoute = useCallback(
    (text: string) => text.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).some((w) => w.length >= 4 && routeWords.has(w)),
    [routeWords],
  );

  const handleResult = useCallback(
    async (r: ListenResult) => {
      if (!lang) return;
      if (r.kind === "denied") {
        setMicBlocked(true);
        setFailures(2);
        setCaption({ main: t(lang, "micBlocked"), tone: "warn" });
        return;
      }
      if (r.kind === "silence") {
        await sayPhrase("tapMic", lang, "info");
        return;
      }
      if (r.kind === "cancelled") return;
      if (r.kind !== "ok") {
        setFailures((f) => f + 1);
        await sayPhrase(r.kind === "noise" ? "noise" : "error", lang, "warn");
        return;
      }
      const text = r.transcript;
      const words = text.split(/\s+/).filter(Boolean).length;

      // Saying a language name switches language at any time.
      const named = languageNamedIn(text);
      if (named && named !== lang && words <= 4) {
        chooseLanguage(named);
        return;
      }
      // "Yes, please ask the owner" is a yes too, so allow a short sentence while the offer is open.
      const yn = pending?.kind === "askOwner" ? askOwnerReply(text) : null;
      const cmd = words <= 4 ? matchCommand(text) : null;
      if (pending?.kind === "askOwner" && yn) {
        askOwnerRun.current++;
        const p = pending;
        setPending(null);
        if (yn === "yes") {
          if (await sendToOwner(p.question, "question", p.audio)) await sayPhrase("waitingOwner", lang, "info");
        } else setCaption(null);
        return;
      }
      if (cmd === "next") return goTo(idx + 1);
      if (cmd === "back") return goTo(idx - 1);
      if (cmd === "repeat") return goTo(idx);
      if (cmd === "arrived" && (idx === total - 1 || !mentionsRoute(text))) return arriveRef.current();

      if (pending?.kind === "landmark") {
        setCaption({ main: text, sub: t(lang, "thinking"), tone: "you" });
        const m = await postJSON<{ atStep: number | null }>(`/api/homes/${home.id}/landmark`, { text, lang });
        if (m.ok && m.atStep !== null) {
          setPending(null);
          goTo(Math.min(total - 1, m.atStep + 1));
          return;
        }
        await sayPhrase("whichLandmark", lang, "info");
        return;
      }
      setFailures(0);
      await ask(text, r.audio, r.lang);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, pending, idx, total, home.id, ask, goTo, sendToOwner, sayPhrase, mentionsRoute],
  );
  handleResultRef.current = handleResult;

  const onMic = async () => {
    stopAll();
    playRun.current++;
    setAutoplaying(false);
    const r = await mic.listen({ context: pending?.kind === "landmark" ? "landmark" : "ask", lang: undefined, keep: true, maxMs: 25000 });
    await handleResult(r);
  };

  // ------------------------------------------------------------ GPS: denied, near, arrived
  useEffect(() => {
    if (phase !== "route" || !lang || gpsAsked.current) return;
    if (geo.status === "denied" || geo.status === "unavailable" || !home.pin) {
      gpsAsked.current = true;
      // Ask after the first step has been spoken.
      const tmo = setTimeout(() => {
        setPending({ kind: "landmark" });
        sayPhrase("whichLandmark", lang, "info");
      }, 9000);
      return () => clearTimeout(tmo);
    }
  }, [geo.status, phase, lang, home.pin, sayPhrase]);

  useEffect(() => {
    if (geo.distance == null) return;
    if (emergency && geo.distance <= NEAR_M && Date.now() - lastLocPost.current > 8000) {
      lastLocPost.current = Date.now();
      postJSON(`/api/homes/${home.id}/location`, { distanceM: geo.distance });
    }
    if (geo.distance > FAR_M) wasFar.current = true;
    if (phase === "route" && wasFar.current && geo.distance <= ARRIVE_M) arriveRef.current();
  }, [geo.distance, emergency, phase, home.id]);

  // ------------------------------------------------------------ arrival + house-rule checks
  const arrive = useCallback(async () => {
    if (arrivedRef.current || !lang) return;
    arrivedRef.current = true;
    playRun.current++;
    stopAll();
    log("arrived");
    if (emergency) {
      setPhase("done");
      const door = loc(home.doorText, lang);
      await sayPhrase("youArrived", lang, "answer");
      if (door) await say(door, lang);
      return;
    }
    setPhase("arrival");
    const main = `${t(lang, "youArrived")}. ${home.rules.length ? t(lang, "arrivedRules") : ""}`.trim();
    setCaption({ main, sub: owner !== lang ? t(owner, "youArrived") : undefined, tone: "answer" });
    await say(main, lang);

    for (let i = 0; i < home.rules.length; i++) {
      const rule = home.rules[i];
      setRuleIdx(i);
      const text = loc(rule.text, lang);
      setCaption({ main: text, sub: owner !== lang ? rule.text[owner] : undefined, tone: rule.important ? "warn" : "info" });
      await say(text, lang);
      if (!rule.important) continue;

      const q = await postJSON<{ question: string }>(`/api/homes/${home.id}/check`, { ruleId: rule.id, lang });
      const question = q.ok ? q.question : t(lang, "checkIntro");
      let result: "understood" | "not_confirmed" = "not_confirmed";
      for (let attempt = 0; attempt < 2; attempt++) {
        setCaption({ main: question, sub: t(lang, "checkIntro"), tone: "info" });
        await say(question, lang);
        const a = await mic.listen({ context: "check", maxMs: 12000, silenceStopMs: 1400, noSpeechTimeoutMs: 8000 });
        if (a.kind === "ok") {
          setCaption({ main: a.transcript, tone: "you" });
          const j = await postJSON<{ understood: boolean; simpler?: string }>(`/api/homes/${home.id}/judge`, {
            ruleId: rule.id,
            lang,
            question,
            answer: a.transcript,
          });
          if (j.ok && j.understood) {
            result = "understood";
            await sayPhrase("thanks", lang, "answer");
            break;
          }
          if (attempt === 0) {
            const simpler = (j.ok && j.simpler) || text;
            setCaption({ main: simpler, sub: t(lang, "notConfirmed"), tone: "warn" });
            await say(`${t(lang, "notConfirmed")} ${simpler}`, lang);
          }
        } else if (attempt === 0) {
          await sayPhrase(a.kind === "silence" ? "tapMic" : "noise", lang, "warn");
        }
      }
      setRuleStatus((s) => ({ ...s, [rule.id]: result }));
      log("rule_check", { ruleId: rule.id, result });
    }
    setRuleIdx(-1);
    setCaption(null);
    setPhase("done");
  }, [lang, emergency, home, loc, log, owner, sayPhrase, mic]);
  arriveRef.current = arrive;

  // ------------------------------------------------------------ render
  const doorLine = useMemo(
    () => [home.door.gate, home.door.floor, home.door.flat && `Flat ${home.door.flat}`].filter(Boolean).join(" · "),
    [home.door],
  );

  if (phase === "lang" || picking || phase === "confirm" || phase === "start") {
    return (
      <LanguageScreen
        phase={picking ? "lang" : phase}
        lang={lang}
        caption={caption}
        micState={mic.state}
        micLevel={mic.level}
        micBlocked={micBlocked}
        fallbackNote={fallbackNote}
        emergency={emergency}
        homeLabel={home.label}
        doorLine={doorLine}
        onMic={() => (mic.state === "listening" ? mic.stop() : detectLanguage())}
        onStopMic={mic.stop}
        onPick={(l) => chooseLanguage(l)}
        onConfirm={() => lang && chooseLanguage(lang, fallbackNote)}
        onChange={() => {
          confirmRun.current++;
          mic.cancel();
          setPhase("lang");
          setCaption(null);
        }}
        onConfirmMic={() => (mic.state === "listening" ? mic.stop() : lang && listenConfirm(lang, fallbackNote))}
        onClose={picking ? () => setPicking(false) : undefined}
      />
    );
  }

  if (!lang) return null;

  if (phase === "loading") {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-4 px-4 text-center" role="status" aria-busy="true">
        <div className="panel overflow-hidden text-left motion-safe:animate-pulse" aria-hidden>
          <div className="flex gap-1 px-5 pt-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="h-1 flex-1 rounded-full bg-line" />
            ))}
          </div>
          <div className="px-5 pb-5 pt-4">
            <div className="h-3 w-20 rounded bg-line" />
            <div className="mt-4 h-7 w-full rounded bg-line" />
            <div className="mt-2 h-7 w-3/4 rounded bg-line" />
            <div className="mt-5 border-t border-line pt-3">
              <div className="h-3 w-16 rounded bg-line" />
              <div className="mt-2 h-4 w-2/3 rounded bg-line" />
            </div>
          </div>
        </div>
        <p className="text-lg font-medium">{langInfo(lang).native}</p>
      </div>
    );
  }

  const ownerText = step?.text[owner] ?? "";
  const visitorText = step ? loc(step.text, lang) : "";
  const isLast = idx === total - 1;
  const tone = emergency ? "danger" : "ink";

  return (
    <div className={`min-h-screen pb-10 ${emergency ? "bg-danger-soft" : ""}`}>
      <header className={`sticky top-0 z-[500] border-b ${emergency ? "border-danger bg-danger text-white" : "border-line bg-white/90 backdrop-blur"}`}>
        <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-6 w-6 shrink-0" />
            <span className="truncate text-sm font-semibold">{emergency ? t(lang, "emergency") : home.label}</span>
          </div>
          <button
            onClick={() => setPicking(true)}
            disabled={phase === "arrival"}
            className={`shrink-0 rounded-full border px-3 py-1 text-sm font-medium disabled:opacity-50 ${emergency ? "border-white/40" : "border-line bg-white"}`}
            aria-label="Change language"
          >
            {langInfo(lang).native}
          </button>
        </div>
      </header>

      {!online && <div className="bg-ink px-4 py-2 text-center text-sm text-white">{t(lang, "offline")}</div>}

      <main className="mx-auto flex max-w-md flex-col gap-4 px-4 pt-4">
        {fallbackNote && <p className="rounded-xl bg-white px-4 py-2 text-sm text-muted ring-1 ring-line">{fallbackNote}</p>}

        {phase === "done" && (
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-white p-6 text-center ring-1 ring-line motion-safe:animate-fadeup">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-accent text-white">
              <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <h2 className="text-2xl font-bold tracking-tight">{t(lang, "youArrived")}</h2>
            {/* The door card below carries gate, floor and flat; repeat them here only if it's absent. */}
            {doorLine && !loc(home.doorText, lang) && <p className="text-xl font-semibold leading-snug text-ink-soft">{doorLine}</p>}
          </div>
        )}

        {(emergency || phase === "done") && loc(home.doorText, lang) && (
          <div className={`rounded-2xl bg-white p-4 ring-1 ${emergency ? "ring-danger/30" : "ring-line"}`}>
            <p className={`text-lg font-bold ${emergency ? "text-danger-ink" : ""}`}>{doorLine}</p>
            <p className="mt-0.5 text-[16px] leading-snug text-ink-soft">{loc(home.doorText, lang)}</p>
          </div>
        )}

        {caption && <CaptionCard caption={caption} />}

        {pending?.kind === "askOwner" && (
          <div className="grid grid-cols-2 gap-2">
            <button className="btn-accent" onClick={() => { askOwnerRun.current++; mic.cancel(); handleResult({ kind: "ok", transcript: "yes" } as ListenResult); }}>
              {t(lang, "yes")}
            </button>
            <button className="btn-secondary" onClick={() => { askOwnerRun.current++; mic.cancel(); setPending(null); setCaption(null); }}>
              {t(lang, "no")}
            </button>
          </div>
        )}
        {pending?.kind === "clarify" && (
          <div className="grid grid-cols-2 gap-2">
            {pending.options.map((o) => (
              <button key={o} className="btn-secondary" onClick={() => { setPending(null); ask(o, undefined, "en-IN"); }}>
                {o}
              </button>
            ))}
          </div>
        )}

        {phase === "route" && step && (
          <>
            <section key={idx} className="panel overflow-hidden motion-safe:animate-fadeup" aria-live="polite">
              <div className="flex gap-1 px-5 pt-5" aria-hidden>
                {home.steps.map((s, i) => (
                  <span key={s.step_no} className={`h-1 flex-1 rounded-full transition-colors duration-300 ${i <= idx ? (emergency ? "bg-danger" : "bg-accent") : "bg-line"}`} />
                ))}
              </div>
              <div className="px-5 pb-5 pt-4">
                <p className="eyebrow">
                  {t(lang, "step")} {step.step_no} / {total}
                  {autoplaying && <span className="ml-2 normal-case tracking-normal text-danger-ink">· {t(lang, "autoplay")}</span>}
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
              <button className="btn-secondary px-4" onClick={() => goTo(idx - 1)} disabled={idx === 0} aria-label={t(lang, "back")}>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button className="btn-secondary" onClick={() => (emergency && autoplaying ? goTo(idx) : goTo(idx))}>
                {t(lang, "repeat")}
              </button>
              {isLast ? (
                <button className={emergency ? "btn-danger" : "btn-accent"} onClick={() => arriveRef.current()}>
                  {t(lang, "arrived")}
                </button>
              ) : (
                <button className={emergency ? "btn-danger" : "btn-primary"} onClick={() => goTo(idx + 1)}>
                  {t(lang, "next")}
                </button>
              )}
            </div>

            <div className="flex items-center justify-between">
              <button className="text-sm font-medium text-muted underline underline-offset-4" onClick={hearOwner}>
                {t(lang, "hearOwner")}
              </button>
              {emergency && (
                <button className="text-sm font-medium text-danger-ink underline underline-offset-4" onClick={autoplayAll}>
                  {t(lang, "replayAll")}
                </button>
              )}
            </div>

            {failures >= 2 || micBlocked ? (
              <div className="grid grid-cols-2 gap-2" role="group" aria-label="Fallback actions">
                <button className="btn-primary h-20 text-lg" onClick={() => goTo(idx + 1)}>{t(lang, "next")}</button>
                <button className="btn-secondary h-20 text-lg" onClick={() => goTo(idx)}>{t(lang, "repeat")}</button>
                <button className="btn-secondary h-20 text-lg" onClick={() => setTalkOpen(true)}>{t(lang, "askOwner")}</button>
                <button className="btn-secondary h-20 text-lg" onClick={() => mapRef.current?.scrollIntoView({ behavior: "smooth" })}>
                  {t(lang, "showMap")}
                </button>
                {!micBlocked && (
                  <button className="col-span-2 py-2 text-sm text-muted underline" onClick={() => setFailures(0)}>
                    {t(lang, "holdToAsk")}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-line">
                <MicButton size="md" tone={tone} state={mic.state} level={mic.level} onStart={onMic} onStop={mic.stop} label={t(lang, "holdToAsk")} />
                <div className="min-w-0">
                  <p className="font-semibold">
                    {mic.state === "listening" ? t(lang, "listening") : mic.state === "thinking" ? t(lang, "thinking") : t(lang, "holdToAsk")}
                  </p>
                  <p className="text-sm text-muted">{pending?.kind === "landmark" ? t(lang, "whichLandmark") : t(lang, "examples")}</p>
                </div>
              </div>
            )}
          </>
        )}

        {(phase === "arrival" || (phase === "done" && !emergency && home.rules.length > 0)) && (
          <section className="panel panel-pad" aria-live="polite">
            <h2 className="eyebrow">{t(lang, "houseRules")}</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {home.rules.map((r, i) => (
                <li key={r.id} className={`rounded-xl p-3 ${i === ruleIdx ? "bg-canvas ring-1 ring-ink/10" : ""}`}>
                  <p className="text-[17px] leading-snug">
                    {r.important && (
                      <span className="mr-2 rounded-md bg-danger-soft px-1.5 py-0.5 align-middle text-xs font-semibold text-danger-ink">
                        {t(lang, "important")}
                      </span>
                    )}
                    {loc(r.text, lang)}
                  </p>
                  {ruleStatus[r.id] && (
                    <p className={`mt-1 text-sm font-medium ${ruleStatus[r.id] === "understood" ? "text-accent" : "text-danger-ink"}`}>
                      {ruleStatus[r.id] === "understood" ? "✓" : "!"} {t(lang, ruleStatus[r.id] === "understood" ? "thanks" : "notConfirmed")}
                    </p>
                  )}
                </li>
              ))}
            </ul>
            {phase === "arrival" && (
              <div className="mt-4 flex items-center gap-3">
                <MicButton size="md" state={mic.state} level={mic.level} onStart={() => undefined} onStop={mic.stop} label={t(lang, "listening")} disabled={mic.state === "idle"} />
                <p className="text-sm text-muted">
                  {mic.state === "listening" ? t(lang, "listening") : mic.state === "thinking" ? t(lang, "thinking") : ""}
                </p>
              </div>
            )}
          </section>
        )}

        <div ref={mapRef}>
          {home.pin ? (
            <div className="relative">
              <MapView pin={home.pin} me={geo.me} tone={emergency ? "danger" : "accent"} />
              <div className="pointer-events-none absolute right-3 top-3 z-[400] rounded-full bg-white px-3 py-1 text-sm font-semibold shadow-sm ring-1 ring-line">
                {geo.distance != null
                  ? `${formatDistance(geo.distance)} ${t(lang, "away")}`
                  : geo.status === "pending"
                    ? "…"
                    : t(lang, "gpsOff")}
              </div>
            </div>
          ) : null}
        </div>

        {phase === "route" && !isLast && (
          <button className="btn-secondary w-full" onClick={() => arriveRef.current()}>
            {t(lang, "arrived")}
          </button>
        )}

        {/* Talk to the owner: deliberately the last, quietest option. */}
        <div className="pt-2 text-center">
          <button className="text-sm text-muted" onClick={() => setTalkOpen(true)}>
            {t(lang, "stillLost")} <span className="font-semibold text-ink underline underline-offset-4">{t(lang, "talkOwner")}</span>
          </button>
        </div>
      </main>

      {talkOpen && (
        <TalkSheet
          lang={lang}
          ownerLang={owner}
          thread={thread}
          waiting={waitingOwner}
          tone={emergency ? "danger" : "accent"}
          onSend={(text, audio) => sendToOwner(text, "talk", audio)}
          onClose={() => setTalkOpen(false)}
        />
      )}
    </div>
  );
}

function CaptionCard({ caption }: { caption: Caption }) {
  const styles: Record<NonNullable<Caption["tone"]>, string> = {
    info: "bg-white ring-line",
    answer: "bg-accent-soft ring-accent/20",
    warn: "bg-amber-50 ring-amber-200",
    owner: "bg-ink text-white ring-ink",
    you: "bg-white ring-line",
  };
  const tone = caption.tone ?? "info";
  return (
    <div className={`rounded-2xl px-4 py-3 ring-1 ${styles[tone]}`} aria-live="assertive" data-caption={tone}>
      <p className={`text-[19px] font-semibold leading-snug ${tone === "you" ? "text-ink-soft" : ""}`}>
        {tone === "you" ? `“${caption.main}”` : caption.main}
      </p>
      {caption.sub && <p className={`mt-1 text-sm ${tone === "owner" ? "text-white/70" : "text-muted"}`}>{caption.sub}</p>}
    </div>
  );
}

function LanguageScreen(props: {
  phase: Phase;
  lang: LangCode | null;
  caption: Caption | null;
  micState: "idle" | "listening" | "thinking";
  micLevel: number;
  micBlocked: boolean;
  fallbackNote: string | null;
  emergency: boolean;
  homeLabel?: string;
  doorLine?: string;
  onMic: () => void;
  onStopMic: () => void;
  onPick: (l: LangCode) => void;
  onConfirm: () => void;
  onChange: () => void;
  onConfirmMic: () => void;
  onClose?: () => void;
}) {
  const { phase, lang } = props;
  return (
    <div className={`min-h-[calc(100vh-37px)] ${props.emergency ? "bg-danger-soft" : ""}`}>
      <div className="mx-auto flex max-w-md flex-col px-4">
        <header className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandMark />
            <span className="font-semibold">{props.emergency ? "Emergency route" : "Raasta"}</span>
          </div>
          {props.onClose && (
            <button className="text-sm font-medium text-muted" onClick={props.onClose}>
              {lang ? t(lang, "close") : "Close"}
            </button>
          )}
        </header>

        {phase === "start" && lang ? (
          <main className="flex flex-1 flex-col items-center gap-6 pb-10 pt-16 text-center">
            <p className="text-lg text-muted">{langInfo(lang).native}</p>
            {props.emergency && (props.homeLabel || props.doorLine) && (
              <div className="w-full rounded-2xl bg-danger-soft p-4 text-danger-ink ring-1 ring-danger/30">
                {props.homeLabel && <p className="text-lg font-bold leading-snug">{props.homeLabel}</p>}
                {props.doorLine && <p className="mt-1 text-xl font-semibold leading-snug">{props.doorLine}</p>}
              </div>
            )}
            <button className={`${props.emergency ? "btn-danger" : "btn-primary"} h-16 w-full text-xl`} onClick={props.onConfirm}>
              {t(lang, "start")}
            </button>
            <button className="text-sm text-muted underline" onClick={props.onChange}>
              {t("en-IN", "chooseLang")}
            </button>
          </main>
        ) : phase === "confirm" && lang ? (
          <main className="flex flex-1 flex-col gap-6 pb-10 pt-10">
            <div>
              <p className="eyebrow">{langInfo(lang).name}</p>
              <h1 className="mt-2 text-[32px] font-bold leading-tight tracking-tight">
                {t(lang, "confirmLang", { lang: langInfo(lang).native })}
              </h1>
              {props.fallbackNote && <p className="mt-2 text-muted">{props.fallbackNote}</p>}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button className={`${props.emergency ? "btn-danger" : "btn-primary"} h-16 text-lg`} onClick={props.onConfirm}>
                {t(lang, "yes")}
              </button>
              <button className="btn-secondary h-16 text-lg" onClick={props.onChange}>
                {t(lang, "no")}
              </button>
            </div>
            {!props.micBlocked && (
              <div className="flex items-center gap-4 rounded-2xl bg-white p-4 ring-1 ring-line">
                <MicButton
                  size="md"
                  tone={props.emergency ? "danger" : "ink"}
                  state={props.micState}
                  level={props.micLevel}
                  onStart={props.onConfirmMic}
                  onStop={props.onStopMic}
                  label={`${t(lang, "yes")} / ${t(lang, "no")}`}
                />
                <p className="text-[15px] font-medium">
                  {props.micState === "listening"
                    ? t(lang, "listening")
                    : props.micState === "thinking"
                      ? t(lang, "thinking")
                      : `“${t(lang, "yes")}” / “${t(lang, "no")}”`}
                </p>
              </div>
            )}
          </main>
        ) : (
          <main className="flex flex-1 flex-col gap-6 pb-10 pt-4">
            <div>
              <h1 className="text-[28px] font-bold leading-tight tracking-tight">{t("hi-IN", "chooseLang")}</h1>
              <p className="mt-1 text-lg text-muted">{t("en-IN", "chooseLang")}</p>
            </div>

            {!props.micBlocked && (
              <div className="flex flex-col items-center gap-3 py-2">
                <MicButton
                  size="lg"
                  tone={props.emergency ? "danger" : "ink"}
                  state={props.micState}
                  level={props.micLevel}
                  onStart={props.onMic}
                  onStop={props.onStopMic}
                  label="Say your language"
                />
                <p className="text-sm text-muted">
                  {props.micState === "listening" ? "सुन रहा हूँ · Listening" : props.micState === "thinking" ? "…" : "बोलने के लिए दबाएँ · Tap to speak"}
                </p>
              </div>
            )}
            {props.caption && <CaptionCard caption={props.caption} />}

            <div className="grid grid-cols-2 gap-2">
              {LANGS.map((l) => (
                <button
                  key={l.code}
                  onClick={() => props.onPick(l.code)}
                  className={`flex h-16 flex-col items-start justify-center rounded-xl border px-4 text-left transition-colors ${
                    lang === l.code ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"
                  }`}
                >
                  <span className="text-[17px] font-semibold leading-tight">{l.native}</span>
                  <span className={`text-xs ${lang === l.code ? "text-white/70" : "text-muted"}`}>{l.name}</span>
                </button>
              ))}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
