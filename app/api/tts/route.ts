import { tts } from "@/lib/sarvam";
import { isLangCode } from "@/lib/languages";

export const dynamic = "force-dynamic";

/**
 * GET /api/tts?text=&lang= -> audio/wav. 204 means "use the browser voice"
 * (demo mode or Sarvam unavailable). GET so the browser Cache API can store clips offline.
 */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const text = (u.searchParams.get("text") ?? "").slice(0, 2400);
  const lang = u.searchParams.get("lang");
  if (!text.trim() || !isLangCode(lang)) return new Response(null, { status: 204 });
  try {
    const wav = await tts(text, lang);
    if (!wav) return new Response(null, { status: 204 });
    return new Response(new Uint8Array(wav), {
      headers: { "Content-Type": "audio/wav", "Cache-Control": "public, max-age=604800" },
    });
  } catch (e) {
    console.error("[tts]", e instanceof Error ? e.message : e);
    return new Response(null, { status: 204, headers: { "X-Raasta-Fallback": "1" } });
  }
}
