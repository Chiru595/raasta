import { notFound } from "next/navigation";
import type { Metadata } from "next";
import VisitorApp from "@/components/visitor/VisitorApp";
import { getHome } from "@/lib/store";
import { toPublicHome } from "@/lib/types";
import { isLangCode } from "@/lib/languages";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Directions · Raasta" };

export default async function VisitorPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { mode?: string; lang?: string };
}) {
  const home = await getHome(params.id);
  if (!home) notFound();
  return (
    <VisitorApp
      home={toPublicHome(home)}
      emergency={searchParams.mode === "emergency"}
      initialLang={isLangCode(searchParams.lang) ? searchParams.lang : null}
    />
  );
}
