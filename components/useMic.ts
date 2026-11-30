"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Recorder, micSupported, startTone, type StopReason } from "@/lib/client/recorder";
import { transcribe, type SttResponse } from "@/lib/client/api";
import { stopAll } from "@/lib/client/voice";

export type MicState = "idle" | "listening" | "thinking";

export interface ListenOptions {
  context: string;
  lang?: string;
  keep?: boolean;
  maxMs?: number;
  /** Auto-stop after this much silence once speech started (0 = tap to stop only). */
  silenceStopMs?: number;
  /** Give up if nothing is said for this long. Defaults to 8 s. */
  noSpeechTimeoutMs?: number;
}

export type ListenResult =
  | ({ kind: "ok" } & SttResponse)
  | { kind: "noise"; transcript: string }
  | { kind: "silence" }
  | { kind: "denied" }
  | { kind: "error" }
  | { kind: "cancelled" };

/**
 * One microphone turn: tone, record (with VAD), upload, transcribe.
 * `listen()` resolves when the turn completes; `stop()` ends recording early (tap-to-stop).
 */
export function useMic() {
  const [state, setState] = useState<MicState>("idle");
  const [level, setLevel] = useState(0);
  const rec = useRef<Recorder | null>(null);
  const busy = useRef(false);

  useEffect(() => () => rec.current?.cancel(), []);

  const listen = useCallback(async (opts: ListenOptions): Promise<ListenResult> => {
    if (busy.current) return { kind: "cancelled" };
    if (!micSupported()) return { kind: "denied" };
    busy.current = true;
    stopAll();
    const r = new Recorder();
    rec.current = r;
    let reason: StopReason = "manual";
    try {
      startTone();
      await new Promise((res) => setTimeout(res, 180)); // don't record our own tone
      await r.start({
        maxMs: opts.maxMs ?? 30000,
        silenceStopMs: opts.silenceStopMs ?? 1600,
        noSpeechTimeoutMs: opts.noSpeechTimeoutMs ?? 8000,
        onLevel: setLevel,
      });
      setState("listening");
      const recording = await r.result();
      reason = recording.reason;
      setLevel(0);
      if (!recording.hadSpeech && reason === "nospeech") return { kind: "silence" };
      if (recording.durationMs < 400) return { kind: "cancelled" };
      setState("thinking");
      const res = await transcribe(recording.wav, { context: opts.context, lang: opts.lang, keep: opts.keep });
      if (!res.ok) return { kind: "error" };
      if (res.quality === "noise") return { kind: "noise", transcript: res.transcript };
      return { kind: "ok", ...res };
    } catch (e) {
      const name = e instanceof Error ? e.name : "";
      return name === "NotAllowedError" || name === "SecurityError" || name === "NotFoundError" ? { kind: "denied" } : { kind: "error" };
    } finally {
      busy.current = false;
      rec.current = null;
      setState("idle");
      setLevel(0);
    }
  }, []);

  const stop = useCallback(() => {
    rec.current?.stop().catch(() => undefined);
  }, []);

  const cancel = useCallback(() => {
    rec.current?.cancel();
  }, []);

  return { state, level, listen, stop, cancel, isBusy: () => busy.current };
}
