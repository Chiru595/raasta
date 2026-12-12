import { cache } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import VisitorApp from "@/components/visitor/VisitorApp";
import { getHome } from "@/lib/store";
import { toPublicHome } from "@/lib/types";
import { isLangCode } from "@/lib/languages";

export const dynamic = "force-dynamic";

// One store read per request, shared by generateMetadata and the page.
const loadHome = cache(getHome);

// The share link unfurls in WhatsApp as "Directions to <home>". The page itself stays out of
// search engines: it describes a private home.
export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const home = await loadHome(params.id);
  const title = home ? `Directions to ${home.label} · Raasta` : "Directions · Raasta";
  const description = "Step-by-step voice directions to the door, in your own language. Tap to start, no app needed.";
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, images: [{ url: "/og.jpg", width: 1200, height: 600 }] },
  };
}

export default async function VisitorPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { mode?: string; lang?: string };
}) {
  const home = await loadHome(params.id);
  if (!home) notFound();
  return (
    <VisitorApp
      home={toPublicHome(home)}
      emergency={searchParams.mode === "emergency"}
      initialLang={isLangCode(searchParams.lang) ? searchParams.lang : null}
    />
  );
}
