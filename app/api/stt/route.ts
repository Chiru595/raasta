import { stt } from "@/lib/sarvam";
import { saveAudio } from "@/lib/store";
import { isLangCode, resolveLang } from "@/lib/languages";
import { fail, ok } from "@/lib/http";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Contexts where a one-word answer is normal (language names, yes/no, commands).
const SHORT_OK = new Set(["language", "command", "confirm", "edit", "check", "landmark", "owner"]);

/**
 * Speech to text. multipart: audio (16 kHz mono WAV), context, lang? (skip detection), keep=1 (store audio).
 * Returns a `quality` flag so the client can show the "too much noise" path.
 */
export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("audio");
    if (!(file instanceof Blob) || file.size < 100) return fail(400, "No audio received.");
    if (file.size > 8 * 1024 * 1024) return fail(413, "Recording too long.");
    const context = String(form.get("context") ?? "ask");
    const langHint = form.get("lang");
    const buf = Buffer.from(await file.arrayBuffer());

    const r = await stt(buf, { context, lang: isLangCode(langHint) ? langHint : undefined });
    const wordCount = r.transcript.split(/\s+/).filter(Boolean).length;
    const noisy =
      !r.transcript ||
      (!SHORT_OK.has(context) && wordCount < 2) ||
      (r.confidence !== null && r.confidence < 0.3);
    const resolved = resolveLang(r.language);
    const audio = form.get("keep") === "1" && !noisy ? await saveAudio(buf) : undefined;

    return ok({
      transcript: r.transcript,
      lang: r.language ? resolved.code : null,
      detected: r.language,
      fellBackFrom: r.language ? resolved.fellBackFrom : undefined,
      confidence: r.confidence,
      durationSec: r.durationSec,
      words: wordCount,
      quality: noisy ? "noise" : "ok",
      audio,
      demo: r.demo,
    });
  } catch (e) {
    console.error("[stt]", e instanceof Error ? e.message : e);
    return fail(502, "We couldn't hear that clearly.", { quality: "error" });
  }
}
