"use client";

import { useEffect, useRef, useState } from "react";
import { isSpeaking, onSpeaking } from "@/lib/client/voice";
import type { MicState } from "./useMic";

interface Props {
  state: MicState;
  level?: number;
  /** Tap: press once to start, again to stop. Hold: press and hold to talk. Both always work. */
  onStart: () => void;
  onStop: () => void;
  size?: "xl" | "lg" | "md";
  tone?: "ink" | "accent" | "danger";
  label?: string;
  disabled?: boolean;
}

const SIZES = { xl: "w-[min(56vw,220px)]", lg: "w-[132px]", md: "w-[76px]" };
const ICON = { xl: "h-16 w-16", lg: "h-11 w-11", md: "h-7 w-7" };
const TONES = {
  ink: "bg-ink text-white",
  accent: "bg-accent text-white",
  danger: "bg-danger text-white",
};
const RING = { ink: "animate-ring", accent: "animate-ring", danger: "animate-ringdanger" };

/** The one big mic. Pulses while listening, spins while thinking, shows a waveform while speaking. */
export default function MicButton({ state, level = 0, onStart, onStop, size = "xl", tone = "ink", label, disabled }: Props) {
  const [speaking, setSpeaking] = useState(false);
  const pressedAt = useRef(0);
  const startedByPress = useRef(false);

  useEffect(() => {
    // Speech may already be playing when this button mounts (e.g. a prompt right after a screen change).
    setSpeaking(isSpeaking());
    const off = onSpeaking(setSpeaking);
    return () => {
      off();
    };
  }, []);

  const down = () => {
    if (disabled) return;
    pressedAt.current = Date.now();
    if (state === "idle") {
      startedByPress.current = true;
      onStart();
    } else if (state === "listening") {
      startedByPress.current = false;
      onStop();
    }
  };
  const up = () => {
    // Released after a long press: that's push-to-talk, so stop. A quick tap keeps listening.
    if (startedByPress.current && state !== "thinking" && Date.now() - pressedAt.current > 450) onStop();
    startedByPress.current = false;
  };

  const scale = state === "listening" ? 1 + Math.min(level, 1) * 0.08 : 1;

  return (
    <div className="flex flex-col items-center gap-3">
      <button
        type="button"
        disabled={disabled || state === "thinking"}
        onPointerDown={(e) => {
          e.preventDefault();
          down();
        }}
        onPointerUp={up}
        onPointerLeave={() => startedByPress.current && Date.now() - pressedAt.current > 450 && up()}
        onContextMenu={(e) => e.preventDefault()}
        aria-label={label ?? (state === "listening" ? "Stop" : "Speak")}
        aria-pressed={state === "listening"}
        style={{ transform: `scale(${scale})`, touchAction: "none" }}
        className={`relative flex aspect-square select-none items-center justify-center rounded-full transition-transform duration-75 disabled:opacity-60 ${SIZES[size]} ${TONES[tone]} ${
          state === "listening" ? RING[tone] : ""
        }`}
      >
        {state === "thinking" ? (
          <span className={`${ICON[size]} animate-spin rounded-full border-[3px] border-white/30 border-t-white`} aria-hidden />
        ) : speaking && state === "idle" ? (
          <span className="flex h-1/3 items-center gap-[6%]" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className="h-full w-[7px] animate-wave rounded-full bg-white" style={{ animationDelay: `${i * 0.12}s` }} />
            ))}
          </span>
        ) : state === "listening" ? (
          <span className={`${size === "md" ? "h-5 w-5" : "h-9 w-9"} rounded-md bg-white`} aria-hidden />
        ) : (
          <svg viewBox="0 0 24 24" className={ICON[size]} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0 0 14 0M12 18v3" strokeLinecap="round" />
          </svg>
        )}
      </button>
    </div>
  );
}
