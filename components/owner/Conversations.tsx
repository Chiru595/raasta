"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { OwnerHome, RelayMessage } from "@/lib/types";
import { langInfo } from "@/lib/languages";
import { timeAgo } from "@/lib/format";
import { ownerHeaders, postJSON } from "@/lib/client/api";
import { playClip, say } from "@/lib/client/voice";
import MicButton from "@/components/MicButton";
import { useMic } from "@/components/useMic";

interface Props {
  home: OwnerHome;
  ownerKey: string | null;
  now: number;
  onSent: (m: RelayMessage) => void;
}

/**
 * Owner's relay inbox: one thread per visitor. Visitor messages arrive translated into the
 * owner's language; the owner replies by voice and the visitor hears it in theirs.
 */
export default function Conversations({ home, ownerKey, now, onSent }: Props) {
  const ownerLang = home.ownerLang;
  const [speakAloud, setSpeakAloud] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [sending, setSending] = useState(false);
  const mic = useMic();
  const heard = useRef<Set<string>>(new Set(home.relay.map((m) => m.id)));

  const threads = useMemo(() => {
    const map = new Map<string, RelayMessage[]>();
    for (const m of home.relay) map.set(m.visitorId, [...(map.get(m.visitorId) ?? []), m]);
    return [...map.entries()]
      .map(([visitorId, msgs]) => ({ visitorId, msgs, last: msgs[msgs.length - 1] }))
      .sort((a, b) => b.last.createdAt.localeCompare(a.last.createdAt));
  }, [home.relay]);

  // Read new visitor messages aloud in the owner's language (once the owner opts in).
  useEffect(() => {
    const fresh = home.relay.filter((m) => !heard.current.has(m.id));
    fresh.forEach((m) => heard.current.add(m.id));
    const incoming = fresh.filter((m) => m.from === "visitor");
    if (speakAloud && incoming.length) say(incoming[incoming.length - 1].textOwner, ownerLang);
    if (incoming.length && !active) setActive(incoming[incoming.length - 1].visitorId);
  }, [home.relay, speakAloud, ownerLang, active]);

  const send = async (visitorId: string, text: string, audio?: string) => {
    const res = await postJSON<{ message: RelayMessage }>(
      `/api/homes/${home.id}/relay`,
      { visitorId, from: "owner", kind: "talk", text, audio },
      30000,
      ownerHeaders(ownerKey),
    );
    if (res.ok) onSent(res.message);
    else setNotice("Couldn't send. Check your connection.");
    return res.ok;
  };

  const reply = async (visitorId: string) => {
    setNotice(null);
    const r = await mic.listen({ context: "reply", lang: ownerLang, keep: true, maxMs: 30000 });
    if (r.kind === "cancelled") return;
    if (r.kind !== "ok") {
      setNotice(
        r.kind === "silence"
          ? "Didn't hear anything. Tap the mic and speak."
          : r.kind === "denied"
            ? "Microphone is blocked. Type your reply below."
            : "Too much noise. Hold the phone closer, or type your reply below.",
      );
      return;
    }
    await send(visitorId, r.transcript, r.audio);
  };

  // Typed fallback for when speaking isn't possible (meeting, noisy room, mic blocked).
  const sendTyped = async (visitorId: string) => {
    const text = typed.trim();
    if (!text || sending) return;
    setNotice(null);
    setSending(true);
    if (await send(visitorId, text)) setTyped("");
    setSending(false);
  };

  const waiting = threads.filter((t) => t.last.from === "visitor").length;

  return (
    <section className="panel panel-pad">
      <div className="flex items-center justify-between gap-3">
        <h2 className="eyebrow">Visitor messages</h2>
        <div className="flex items-center gap-2">
          {waiting > 0 && <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-white">{waiting} waiting</span>}
          <button
            onClick={() => {
              setSpeakAloud((v) => !v);
              if (!speakAloud) say(" ", ownerLang); // unlock audio on this tap
            }}
            className={`rounded-full border px-2.5 py-1 text-xs font-medium ${speakAloud ? "border-accent bg-accent-soft text-accent-ink" : "border-line text-muted"}`}
            aria-pressed={speakAloud}
          >
            {speakAloud ? "Reading aloud" : "Read aloud"}
          </button>
        </div>
      </div>

      {threads.length === 0 ? (
        <p className="mt-3 text-[15px] text-muted">
          No messages yet. If the assistant can&apos;t answer a visitor, or they choose to talk to you, their voice appears here in{" "}
          {langInfo(ownerLang).name}.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
          {threads.map((t) => {
            const open = active === t.visitorId;
            return (
              <li key={t.visitorId} className="rounded-xl border border-line">
                <button
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                  onClick={() => setActive(open ? null : t.visitorId)}
                  aria-expanded={open}
                >
                  <div className="min-w-0">
                    <p className="text-xs text-muted">
                      Visitor · {langInfo(t.last.visitorLang).name} · {timeAgo(t.last.createdAt, now)}
                    </p>
                    <p className="truncate font-medium">{t.last.from === "visitor" ? t.last.textOwner : `You: ${t.last.textOwner}`}</p>
                  </div>
                  {t.last.from === "visitor" && <span className="h-2 w-2 shrink-0 rounded-full bg-accent" aria-label="Awaiting reply" />}
                </button>
                {open && (
                  <div className="border-t border-line px-4 pb-4 pt-3">
                    <ul className="flex flex-col gap-2">
                      {t.msgs.map((m) => (
                        <li key={m.id} className={`flex ${m.from === "owner" ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                              m.from === "owner" ? "rounded-br-md bg-ink text-white" : "rounded-bl-md bg-canvas"
                            }`}
                          >
                            <p className="text-[15px] leading-snug">{m.textOwner}</p>
                            {m.from === "visitor" && m.text !== m.textOwner && <p className="mt-1 text-xs text-muted">&ldquo;{m.text}&rdquo;</p>}
                            <div className="mt-1 flex items-center gap-3">
                              {m.from === "visitor" && (
                                <button className="text-xs font-semibold text-accent" onClick={() => say(m.textOwner, ownerLang)}>
                                  Play
                                </button>
                              )}
                              {m.audio && m.from === "visitor" && (
                                <button className="text-xs font-semibold text-muted" onClick={() => playClip(`/api/audio/${m.audio}`)}>
                                  Their voice
                                </button>
                              )}
                              {m.kind === "question" && m.from === "visitor" && (
                                <span className="text-[11px] text-muted">Assistant wasn&apos;t sure</span>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 flex items-center gap-4">
                      <MicButton
                        size="md"
                        tone="accent"
                        state={mic.state}
                        level={mic.level}
                        onStart={() => reply(t.visitorId)}
                        onStop={mic.stop}
                        label="Reply by voice"
                      />
                      <div className="text-sm">
                        <p className="font-medium">
                          {mic.state === "listening" ? "Listening… tap to send" : mic.state === "thinking" ? "Sending…" : "Reply by voice"}
                        </p>
                        <p className="text-muted">Speak in {langInfo(ownerLang).name}. They hear it in {langInfo(t.last.visitorLang).name}.</p>
                      </div>
                    </div>
                    <form
                      className="mt-3 flex gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        sendTyped(t.visitorId);
                      }}
                    >
                      <input
                        value={typed}
                        onChange={(e) => setTyped(e.target.value)}
                        placeholder={`Or type in ${langInfo(ownerLang).name}…`}
                        maxLength={500}
                        className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-white px-3 text-[15px] outline-none focus:border-ink"
                        aria-label="Type a reply"
                      />
                      <button type="submit" className="btn-secondary btn-sm" disabled={!typed.trim() || sending}>
                        {sending ? "…" : "Send"}
                      </button>
                    </form>
                    {notice && <p className="mt-2 text-sm text-danger-ink">{notice}</p>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
