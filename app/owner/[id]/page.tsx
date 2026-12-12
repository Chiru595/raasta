import { notFound } from "next/navigation";
import type { Metadata } from "next";
import QRCode from "qrcode";
import Brand from "@/components/Brand";
import Dashboard from "@/components/owner/Dashboard";
import OwnerLocked from "@/components/owner/OwnerLocked";
import { getHome } from "@/lib/store";
import { baseUrl } from "@/lib/share";
import { langInfo } from "@/lib/languages";
import { ownerKeyOk } from "@/lib/owner";
import { toOwnerHome } from "@/lib/types";

export const dynamic = "force-dynamic";

// Private page: keep it out of search engines and link previews.
export const metadata: Metadata = { title: "Owner dashboard · Raasta", robots: { index: false, follow: false } };

export default async function OwnerPage({ params, searchParams }: { params: { id: string }; searchParams: { new?: string; k?: string } }) {
  const home = await getHome(params.id);
  if (!home) notFound();

  if (!ownerKeyOk(home, searchParams.k)) {
    return (
      <div className="mx-auto max-w-md px-4 pb-16">
        <header className="flex h-16 items-center justify-between">
          <Brand />
          <span className="text-sm text-muted">Owner</span>
        </header>
        <OwnerLocked id={home.id} />
      </div>
    );
  }

  const base = baseUrl();
  const shareUrl = `${base}/r/${home.id}`;
  const emergencyUrl = `${shareUrl}?mode=emergency`;
  const ownerKey = home.ownerKey && searchParams.k === home.ownerKey ? home.ownerKey : null;
  const ownerUrl = ownerKey ? `${base}/owner/${home.id}?k=${ownerKey}` : null;
  const qrDataUrl = await QRCode.toDataURL(shareUrl, { margin: 1, width: 320, color: { dark: "#111111", light: "#FFFFFF" } });

  return (
    <div className="mx-auto max-w-md px-4 pb-16">
      <header className="flex h-16 items-center justify-between">
        <Brand />
        <span className="text-sm text-muted">Owner</span>
      </header>
      {searchParams.new === "1" && (
        <div className="mb-4 mt-2 rounded-2xl bg-accent-soft px-4 py-3 text-accent-ink ring-1 ring-accent/20" role="status">
          <p className="font-semibold">Your Raasta is ready.</p>
          <p className="text-sm">Share the visitor link below, or paste it into your delivery apps&apos; instructions.</p>
        </div>
      )}
      <div className="mb-5 mt-2">
        <h1 className="text-2xl font-bold tracking-tight">{home.label}</h1>
        <p className="mt-1 text-sm text-muted">
          Recorded in {langInfo(home.ownerLang).name} · {home.steps.length} {home.steps.length === 1 ? "step" : "steps"} ·{" "}
          {home.rules.length} {home.rules.length === 1 ? "house rule" : "house rules"}
        </p>
      </div>
      <Dashboard
        initial={toOwnerHome(home)}
        ownerKey={ownerKey}
        ownerUrl={ownerUrl}
        shareUrl={shareUrl}
        emergencyUrl={emergencyUrl}
        qrDataUrl={qrDataUrl}
      />
    </div>
  );
}
