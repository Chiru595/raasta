"use client";

import { useCallback, useEffect, useState } from "react";
import type { OwnerHome } from "@/lib/types";
import { langInfo } from "@/lib/languages";
import { deliveryText, timeAgo } from "@/lib/format";
import { formatDistance } from "@/lib/geo";
import { useCopy } from "@/components/useCopy";
import { getJSON, ownerHeaders, postJSON } from "@/lib/client/api";
import { rememberHome } from "@/lib/client/owner";
import SaveToPhone from "./SaveToPhone";
import { useMic } from "@/components/useMic";
import MicButton from "@/components/MicButton";
import Conversations from "./Conversations";
import { say } from "@/lib/client/voice";

const EMERGENCY_WORDS = /emergen|ಎಮರ್ಜೆನ್ಸಿ|ತುರ್ತು|इमरजेंसी|इमर्जेंसी|आपात|ইমার্জেন্সি|জরুরি|அவசர|ఎమర్జెన్సీ|అత్యవసర|आणीबाणी|അടിയന്തര|ઇમરજન્સી|ਐਮਰਜੈਂਸੀ|ଜରୁରୀ|ambulance|एम्बुलेंस/i;

interface Props {
  initial: OwnerHome;
  /** Private owner key (null for the demo home and homes made before owner keys). */
  ownerKey: string | null;
  ownerUrl: string | null;
  shareUrl: string;
  emergencyUrl: string;
  qrDataUrl: string;
}

const TAG_LABEL: Record<string, string> = { delivery: "Delivery", house_help: "House help", all: "Everyone" };

export default function Dashboard({ initial, ownerKey, ownerUrl, shareUrl, emergencyUrl, qrDataUrl }: Props) {
  const [home, setHome] = useState<OwnerHome>(initial);
  const [now, setNow] = useState(() => Date.now());
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const mic = useMic();
  const ownerLang = home.ownerLang;
  const copy = useCopy();

  // This phone created the home: remember it so the owner can reopen the dashboard later.
  useEffect(() => {
    if (ownerKey) rememberHome({ id: initial.id, key: ownerKey, label: initial.label });
  }, [ownerKey, initial.id, initial.label]);

  // Poll for relay messages, visitor log and emergency proximity, only while the tab is visible.
  useEffect(() => {
    let alive = true;
    const tick = async () => {
      if (document.visibilityState === "hidden") return;
      const r = await getJSON<{ home: OwnerHome }>(`/api/homes/${home.id}/owner`, 8000, ownerHeaders(ownerKey));
      if (alive && r.ok) setHome(r.home);
      if (alive) setNow(Date.now());
    };
    const t = setInterval(tick, 3000);
    const onVisible = () => document.visibilityState === "visible" && tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive = false;
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [home.id, ownerKey]);

  const setEmergency = useCallback(
    async (active: boolean) => {
      const r = await postJSON<{ emergency: OwnerHome["emergency"] }>(`/api/homes/${home.id}/emergency`, { active }, 15000, ownerHeaders(ownerKey));
      if (r.ok) setHome((h) => ({ ...h, emergency: r.emergency }));
      return r.ok;
    },
    [home.id, ownerKey],
  );

  const emergencyMessage = `EMERGENCY. Route to ${home.label}. ${[home.door.floor, home.door.flat && `Flat ${home.door.flat}`, home.door.notes]
    .filter(Boolean)
    .join(", ")}. Voice directions: ${emergencyUrl}`;

  const startEmergency = async () => {
    if (!(await setEmergency(true))) {
      setVoiceNote("Couldn't start emergency mode. Check your connection and try again.");
      return false;
    }
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title: "Emergency directions", text: emergencyMessage, url: emergencyUrl });
      } catch {
        /* user cancelled: the fallback buttons stay visible */
      }
    }
    return true;
  };

  // Owner voice command: say "Emergency" (in any language) to start emergency mode.
  const voiceCommand = async () => {
    setVoiceNote(null);
    const r = await mic.listen({ context: "owner", maxMs: 8000, silenceStopMs: 1200 });
    if (r.kind !== "ok") {
      setVoiceNote(r.kind === "silence" ? "Didn't hear anything." : "Too much noise. Try again closer to the phone.");
      return;
    }
    if (EMERGENCY_WORDS.test(r.transcript)) {
      if (await startEmergency()) say("Emergency link is ready. Share it with the ambulance.", "en-IN");
    } else {
      setVoiceNote(`Heard: "${r.transcript}". Say "Emergency" to start emergency mode.`);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Emergency */}
      {home.emergency.active ? (
        <section className="rounded-2xl border border-danger/30 bg-danger-soft p-5" aria-live="polite">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-danger" />
            <h2 className="font-semibold text-danger-ink">Emergency link active</h2>
          </div>
          <p className="mt-2 text-2xl font-bold text-danger-ink">
            {home.emergency.near
              ? `Driver is ${formatDistance(home.emergency.near.distanceM)} away`
              : "Waiting for the driver to get close"}
          </p>
          {home.emergency.near && (
            <p className="mt-1 text-sm text-danger-ink/80">Updated {timeAgo(home.emergency.near.at, now)}</p>
          )}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <a
              className="btn-danger btn-sm"
              href={`https://wa.me/?text=${encodeURIComponent(emergencyMessage)}`}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp
            </a>
            <button className="btn-secondary btn-sm" onClick={() => copy(emergencyMessage, "emergency")}>
              {copy.copied === "emergency" ? "Copied" : "Copy message"}
            </button>
          </div>
          <button className="mt-3 w-full text-sm font-medium text-danger-ink underline underline-offset-4" onClick={() => setEmergency(false)}>
            End emergency
          </button>
        </section>
      ) : (
        <button onClick={startEmergency} className="btn-danger h-[68px] w-full justify-start gap-4 px-5 text-left">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-lg font-bold">Emergency</span>
            <span className="text-sm font-medium text-white/80">Priority link for the ambulance</span>
          </span>
        </button>
      )}

      {!home.emergency.active && (
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3">
          <MicButton size="md" state={mic.state} level={mic.level} onStart={voiceCommand} onStop={mic.stop} label="Voice command" />
          <div className="min-w-0 text-sm">
            <p className="font-medium">{mic.state === "listening" ? "Listening…" : mic.state === "thinking" ? "Understanding…" : "Hands busy? Say \u201cEmergency\u201d"}</p>
            <p className="truncate text-muted">{voiceNote ?? "Works in any language."}</p>
          </div>
        </div>
      )}

      {/* Share */}
      <section className="panel panel-pad">
        <h2 className="eyebrow">Share your Raasta</h2>
        <div className="mt-4 flex gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qrDataUrl} alt="QR code for your Raasta link" className="h-28 w-28 shrink-0 rounded-lg border border-line" />
          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
            <p className="truncate rounded-lg bg-canvas px-3 py-2 font-mono text-[13px]" title={shareUrl}>
              {shareUrl.replace(/^https?:\/\//, "")}
            </p>
            <button className="btn-primary btn-sm" onClick={() => copy(shareUrl, "link")}>
              {copy.copied === "link" ? "Copied" : "Copy link"}
            </button>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="btn-secondary btn-sm" onClick={() => copy(deliveryText(shareUrl, home.door), "delivery")}>
            {copy.copied === "delivery" ? "Copied" : "Delivery note"}
          </button>
          <a
            className="btn-secondary btn-sm"
            href={`https://wa.me/?text=${encodeURIComponent(deliveryText(shareUrl, home.door))}`}
            target="_blank"
            rel="noreferrer"
          >
            WhatsApp
          </a>
        </div>
      </section>

      {ownerUrl && (
        <section className="panel panel-pad">
          <h2 className="eyebrow">Your private owner link</h2>
          <p className="mt-2 text-[15px] text-muted">
            Only this link opens your dashboard and visitor messages. Save it to open the dashboard on another phone. Don&apos;t share
            it with visitors.
          </p>
          <button className="btn-secondary btn-sm mt-3 w-full" onClick={() => copy(ownerUrl, "owner")}>
            {copy.copied === "owner" ? "Copied" : "Copy owner link"}
          </button>
        </section>
      )}

      {ownerKey && !home.isDemo && <SaveToPhone id={home.id} ownerKey={ownerKey} label={home.label} />}

      <Conversations
        home={home}
        ownerKey={ownerKey}
        now={now}
        onSent={(m) => setHome((h) => ({ ...h, relay: [...h.relay, m] }))}
      />

      {/* Visitor log */}
      <section className="panel panel-pad">
        <h2 className="eyebrow">Visitor log</h2>
        {home.visitorLog.length === 0 ? (
          <p className="mt-3 text-[15px] text-muted">No visits yet. Arrivals and house-rule checks will show here.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {[...home.visitorLog].reverse().slice(0, 20).map((v) => {
              const rule = v.ruleId ? home.rules.find((r) => r.id === v.ruleId) : undefined;
              return (
                <li key={v.id} className="flex items-start justify-between gap-3 text-[15px]">
                  <div className="min-w-0">
                    <p className="font-medium">
                      {v.event === "opened" && "Opened the link"}
                      {v.event === "arrived" && "Arrived"}
                      {v.event === "rule_check" && (rule?.text["en-IN"] ?? rule?.text[ownerLang] ?? "House rule")}
                      {v.mode === "emergency" && <span className="ml-2 text-xs font-semibold text-danger">Emergency</span>}
                    </p>
                    <p className="text-xs text-muted">
                      {langInfo(v.visitorLang).name} · {timeAgo(v.at, now)}
                    </p>
                  </div>
                  {v.result && (
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold ${
                        v.result === "understood" ? "bg-accent-soft text-accent-ink" : "bg-danger-soft text-danger-ink"
                      }`}
                    >
                      {v.result === "understood" ? "Understood" : "Not confirmed"}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Route */}
      <section className="panel panel-pad">
        <h2 className="eyebrow">Your route · {langInfo(ownerLang).name}</h2>
        <ol className="mt-4 flex flex-col">
          {home.steps.map((s, i) => (
            <li key={s.step_no} className="relative flex gap-3 pb-5 last:pb-0">
              {i < home.steps.length - 1 && <span aria-hidden className="absolute left-[13px] top-8 h-[calc(100%-32px)] w-px bg-line" />}
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                {s.step_no}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className="text-[16px] leading-snug">{s.text[ownerLang]}</p>
                {ownerLang !== "en-IN" && s.text["en-IN"] && <p className="mt-0.5 text-sm text-muted">{s.text["en-IN"]}</p>}
              </div>
            </li>
          ))}
        </ol>
        <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-sm">
          <div>
            <dt className="text-muted">Gate</dt>
            <dd className="font-medium">{home.door.gate || "-"}</dd>
          </div>
          <div>
            <dt className="text-muted">Floor</dt>
            <dd className="font-medium">{home.door.floor || "-"}</dd>
          </div>
          <div>
            <dt className="text-muted">Flat</dt>
            <dd className="font-medium">{home.door.flat || "-"}</dd>
          </div>
          {home.door.notes && <dd className="col-span-3 text-muted">{home.door.notes}</dd>}
        </dl>
      </section>

      {/* Rules */}
      <section className="panel panel-pad">
        <h2 className="eyebrow">House rules</h2>
        {home.rules.length === 0 ? (
          <p className="mt-3 text-[15px] text-muted">No house rules.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-3">
            {home.rules.map((r) => (
              <li key={r.id} className="flex flex-col gap-1.5">
                <p className="text-[16px] leading-snug">{r.text[ownerLang]}</p>
                {ownerLang !== "en-IN" && r.text["en-IN"] && <p className="text-sm text-muted">{r.text["en-IN"]}</p>}
                <div className="flex flex-wrap gap-1.5">
                  {r.important && <span className="rounded-md bg-danger-soft px-2 py-0.5 text-xs font-semibold text-danger-ink">Important</span>}
                  {r.tags.map((t) => (
                    <span key={t} className="tag">{TAG_LABEL[t] ?? t}</span>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="flex items-center justify-between rounded-2xl border border-dashed border-line px-4 py-3 text-sm">
        <span className="text-muted">{home.isDemo ? "Demo home." : "Clear messages and the visitor log."}</span>
        <button
          className="font-semibold underline underline-offset-4"
          onClick={async () => {
            if (!home.isDemo && !window.confirm("Clear all visitor messages and the visitor log?")) return;
            await postJSON(home.isDemo ? "/api/demo/reset" : `/api/homes/${home.id}/clear`, {}, 15000, ownerHeaders(ownerKey));
            window.location.reload();
          }}
        >
          {home.isDemo ? "Reset demo" : "Clear history"}
        </button>
      </div>
    </div>
  );
}
