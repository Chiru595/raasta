import { readAudio } from "@/lib/store";
import { fail } from "@/lib/http";

const TYPES: Record<string, string> = { wav: "audio/wav", mp3: "audio/mpeg", webm: "audio/webm", ogg: "audio/ogg" };

export async function GET(_req: Request, { params }: { params: { name: string } }) {
  const buf = await readAudio(params.name);
  if (!buf) return fail(404, "Audio not found.");
  const ext = params.name.split(".").pop() ?? "wav";
  return new Response(new Uint8Array(buf), {
    headers: { "Content-Type": TYPES[ext] ?? "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
