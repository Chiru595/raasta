"use client";

import { useEffect, useRef, useState } from "react";
import type { RelayMessage } from "@/lib/types";
import type { LangCode } from "@/lib/languages";
import { t } from "@/lib/i18n";
import { say } from "@/lib/client/voice";
import MicButton from "@/components/MicButton";
import { useMic } from "@/components/useMic";

interface Props {
  lang: LangCode;
  ownerLang: LangCode;
  thread: RelayMessage[];
  waiting: boolean;
  tone: "accent" | "danger";
  onSend: (text: string, audio?: string) => Promise<boolean>;
  onClose: () => void;
}

/**
 * Talk to the owner: push-to-talk, both ways translated. A human fallback for when the
 * assistant is wrong, so it lives behind a quiet link at the bottom of the visitor page.
 */
export default function TalkSheet({ lang, thread, waiting, tone, onSend, onClose }: Props) {
  const mic = useMic();
  const [note, setNote] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [thread.length]);

  const talk = async () => {
    setNote(null);
    const r = await mic.listen({ context: "relay", lang, keep: true, maxMs: 30000, silenceStopMs: 1800 });
    if (r.kind === "ok") {
      if (await onSend(r.transcript, r.audio)) setNote(t(lang, "sent"));
    } else if (r.kind === "silence") setNote(t(lang, "tapMic"));
    else if (r.kind === "denied") setNote(t(lang, "micBlocked"));
    else if (r.kind !== "cancelled") setNote(t(lang, "noise"));
  };

  // Typed fallback: the mic may be blocked, or it may be too noisy to speak.
  const sendTyped = async () => {
    const text = typed.trim();
    if (!text || sending) return;
    setSending(true);
    setNote(null);
    if (await onSend(text)) {
      setTyped("");
      setNote(t(lang, "sent"));
    }
    setSending(false);
  };

  return (
    <div className="fixed inset-0 z-[1000] flex items-end bg-black/40 motion-safe:animate-fadein" role="dialog" aria-modal="true" aria-label={t(lang, "talkOwner")}>
      <div className="mx-auto flex max-h-[88vh] w-full max-w-md flex-col rounded-t-3xl bg-white motion-safe:animate-sheet">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold">{t(lang, "talkOwner")}</h2>
            <p className="text-sm text-muted">{t(lang, "talkOwnerHint")}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-muted hover:bg-canvas" aria-label={t(lang, "close")}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {thread.length === 0 ? (
            <div className="flex items-center justify-center py-3 text-muted/60" aria-hidden>
              <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1.1-4.4A8 8 0 1 1 21 12z" />
                <path d="M9 11h6M9 14h3.5" />
              </svg>
            </div>
          ) : (
            <ul className="flex flex-col gap-2">
              {thread.map((m) => (
                <li key={m.id} className={`flex ${m.from === "visitor" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                      m.from === "visitor" ? "rounded-br-md bg-canvas" : "rounded-bl-md bg-ink text-white"
                    }`}
                  >
                    <p className="text-[16px] leading-snug">{m.textVisitor}</p>
                    {m.from === "owner" && (
                      <button className="mt-1 text-xs font-semibold text-white/80 underline" onClick={() => say(m.textVisitor, lang)}>
                        {t(lang, "repeat")}
                      </button>
                    )}
                  </div>
                </li>
              ))}
              {waiting && (
                <li className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-md bg-canvas px-4 py-3" aria-label={t(lang, "waitingOwner")}>
                    <span className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <span key={i} className="h-2 w-2 animate-pulse rounded-full bg-muted" style={{ animationDelay: `${i * 0.2}s` }} />
                      ))}
                    </span>
                  </div>
                </li>
              )}
            </ul>
          )}
          <div ref={endRef} />
        </div>

        <div className="flex flex-col items-center gap-2 border-t border-line px-5 pb-8 pt-5">
          <MicButton size="lg" tone={tone} state={mic.state} level={mic.level} onStart={talk} onStop={mic.stop} label={t(lang, "holdToTalk")} />
          <p className="text-sm font-medium">
            {mic.state === "listening" ? t(lang, "listening") : mic.state === "thinking" ? t(lang, "thinking") : t(lang, "holdToTalk")}
          </p>
          {note && <p className="text-sm text-muted">{note}</p>}
          <form
            className="mt-1 flex w-full gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              sendTyped();
            }}
          >
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={t(lang, "typeMessage")}
              maxLength={500}
              className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-[15px] outline-none focus:border-ink"
              aria-label={t(lang, "typeMessage")}
            />
            <button type="submit" className="btn-secondary btn-sm" disabled={!typed.trim() || sending}>
              {t(lang, "send")}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
