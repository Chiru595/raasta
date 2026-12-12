"use client";
// Records the microphone with the Web Audio API and encodes 16 kHz mono 16-bit WAV in the
// browser, so the server never needs ffmpeg. Includes simple voice-activity detection:
// stop after the speaker goes quiet, and give up after N seconds of no speech at all.

export interface RecordOptions {
  maxMs: number;
  /** Stop automatically after this much silence following speech (0 = only manual stop). */
  silenceStopMs?: number;
  /** Stop if no speech starts within this time. */
  noSpeechTimeoutMs?: number;
  onLevel?: (level: number) => void;
  onAutoStop?: (reason: StopReason) => void;
}

export type StopReason = "manual" | "max" | "silence" | "nospeech";

export interface Recording {
  wav: Blob;
  durationMs: number;
  hadSpeech: boolean;
  reason: StopReason;
}

const TARGET_RATE = 16000;
let sharedCtx: AudioContext | null = null;
let sharedStream: MediaStream | null = null;

export function audioContext(): AudioContext {
  if (!sharedCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === "suspended") sharedCtx.resume().catch(() => undefined);
  return sharedCtx;
}

async function micStream(): Promise<MediaStream> {
  if (sharedStream && sharedStream.getAudioTracks().some((t) => t.readyState === "live")) return sharedStream;
  sharedStream = await navigator.mediaDevices.getUserMedia({
    audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  return sharedStream;
}

export function releaseMic() {
  sharedStream?.getTracks().forEach((t) => t.stop());
  sharedStream = null;
}

export function micSupported(): boolean {
  return typeof window !== "undefined" && !!navigator.mediaDevices?.getUserMedia && !!(window.AudioContext || (window as never)["webkitAudioContext"]);
}

/** Short rising tone that marks "listening now". */
export function startTone() {
  try {
    const ctx = audioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(660, ctx.currentTime);
    o.frequency.linearRampToValueAtTime(990, ctx.currentTime + 0.12);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.18);
  } catch {
    /* audio not available */
  }
}

export class Recorder {
  private chunks: Float32Array[] = [];
  private node: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private sink: GainNode | null = null;
  private startedAt = 0;
  private rate = 48000;
  private hadSpeech = false;
  private lastVoiceAt = 0;
  private noiseFloor = 0.01;
  private timer: ReturnType<typeof setInterval> | null = null;
  private resolveFinish: ((r: Recording) => void) | null = null;
  // Created up front so stop()/cancel() can settle it even before start() has finished
  // (e.g. a long press released while the browser's mic-permission prompt is still open).
  private finished: Promise<Recording> = new Promise((res) => (this.resolveFinish = res));
  private stopped = false;

  async start(opts: RecordOptions): Promise<void> {
    const ctx = audioContext();
    const stream = await micStream();
    // Stopped or cancelled while we were waiting for the microphone: don't start recording.
    if (this.stopped) return;
    this.rate = ctx.sampleRate;
    this.source = ctx.createMediaStreamSource(stream);
    this.node = ctx.createScriptProcessor(4096, 1, 1);
    this.sink = ctx.createGain();
    this.sink.gain.value = 0; // keep the graph alive without echoing the mic
    this.startedAt = performance.now();

    let calib = 0;
    this.node.onaudioprocess = (e) => {
      if (this.stopped) return;
      const input = e.inputBuffer.getChannelData(0);
      this.chunks.push(new Float32Array(input));
      let sum = 0;
      for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
      const rms = Math.sqrt(sum / input.length);
      const now = performance.now();
      // First ~250 ms calibrate the background noise floor.
      if (now - this.startedAt < 250) {
        this.noiseFloor = calib === 0 ? rms : (this.noiseFloor + rms) / 2;
        calib++;
      }
      // Cap the floor so speech that starts immediately can't raise the bar above itself.
      const threshold = Math.max(0.02, Math.min(this.noiseFloor * 2.5, 0.06));
      if (rms > threshold) {
        this.hadSpeech = true;
        this.lastVoiceAt = now;
      }
      opts.onLevel?.(Math.min(1, rms / 0.2));
    };
    this.source.connect(this.node);
    this.node.connect(this.sink);
    this.sink.connect(ctx.destination);

    this.timer = setInterval(() => {
      const now = performance.now();
      const elapsed = now - this.startedAt;
      let reason: StopReason | null = null;
      if (elapsed >= opts.maxMs) reason = "max";
      else if (!this.hadSpeech && opts.noSpeechTimeoutMs && elapsed >= opts.noSpeechTimeoutMs) reason = "nospeech";
      else if (this.hadSpeech && opts.silenceStopMs && now - this.lastVoiceAt >= opts.silenceStopMs) reason = "silence";
      if (reason) {
        opts.onAutoStop?.(reason);
        this.finish(reason);
      }
    }, 100);
  }

  /** Resolves with the recording once stopped (manually or automatically). */
  result(): Promise<Recording> {
    return this.finished;
  }

  stop(): Promise<Recording> {
    this.finish("manual");
    return this.result();
  }

  cancel() {
    if (this.stopped) return;
    this.stopped = true;
    this.teardown();
    this.chunks = [];
    // Resolve so anyone awaiting result() is released (an empty, too-short recording = cancelled).
    this.resolveFinish?.({ wav: new Blob([], { type: "audio/wav" }), durationMs: 0, hadSpeech: false, reason: "manual" });
  }

  private teardown() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    try {
      this.source?.disconnect();
      this.node?.disconnect();
      this.sink?.disconnect();
    } catch {
      /* already disconnected */
    }
    if (this.node) this.node.onaudioprocess = null;
  }

  private finish(reason: StopReason) {
    if (this.stopped) return;
    this.stopped = true;
    this.teardown();
    if (!this.startedAt) {
      // Never actually started: settle as an empty (cancelled) recording.
      this.resolveFinish?.({ wav: new Blob([], { type: "audio/wav" }), durationMs: 0, hadSpeech: false, reason });
      return;
    }
    const durationMs = performance.now() - this.startedAt;
    const wav = encodeWav(downsample(merge(this.chunks), this.rate, TARGET_RATE), TARGET_RATE);
    this.chunks = [];
    this.resolveFinish?.({ wav, durationMs, hadSpeech: this.hadSpeech, reason });
  }
}

function merge(chunks: Float32Array[]): Float32Array {
  const len = chunks.reduce((n, c) => n + c.length, 0);
  const out = new Float32Array(len);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

/** Box-filter downsampling (averages each window), good enough for speech recognition. */
function downsample(input: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return input;
  const ratio = from / to;
  const outLen = Math.floor(input.length / ratio);
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

function encodeWav(samples: Float32Array, rate: number): Blob {
  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const w = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  w(8, "WAVE");
  w(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  w(36, "data");
  v.setUint32(40, samples.length * 2, true);
  let off = 44;
  for (let i = 0; i < samples.length; i++, off += 2) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
