import { notFound } from "next/navigation";
import QRCode from "qrcode";
import Brand from "@/components/Brand";
import Dashboard from "@/components/owner/Dashboard";
import { getHome } from "@/lib/store";
import { baseUrl } from "@/lib/share";
import { langInfo } from "@/lib/languages";

export const dynamic = "force-dynamic";

export default async function OwnerPage({ params }: { params: { id: string } }) {
  const home = await getHome(params.id);
  if (!home) notFound();

  const base = baseUrl();
  const shareUrl = `${base}/r/${home.id}`;
  const emergencyUrl = `${shareUrl}?mode=emergency`;
  const qrDataUrl = await QRCode.toDataURL(shareUrl, { margin: 1, width: 320, color: { dark: "#111111", light: "#FFFFFF" } });

  return (
    <div className="mx-auto max-w-md px-4 pb-16">
      <header className="flex h-16 items-center justify-between">
        <Brand />
        <span className="text-sm text-muted">Owner</span>
      </header>
      <div className="mb-5 mt-2">
        <h1 className="text-2xl font-bold tracking-tight">{home.label}</h1>
        <p className="mt-1 text-sm text-muted">
          Recorded in {langInfo(home.ownerLang).name} · {home.steps.length} steps · {home.rules.length} house rules
        </p>
      </div>
      <Dashboard initial={home} shareUrl={shareUrl} emergencyUrl={emergencyUrl} qrDataUrl={qrDataUrl} />
    </div>
  );
}
