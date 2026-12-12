import type { Metadata, Viewport } from "next";
import "./globals.css";
import DemoBanner from "@/components/DemoBanner";
import { isDemoMode } from "@/lib/config";
import { baseUrl } from "@/lib/share";

// Read env at request time, not build time, so demo mode reflects the running container.
export const dynamic = "force-dynamic";

const TITLE = "Raasta - directions to your door, in every language";
const DESCRIPTION = "Speak your directions once. Every visitor hears them in their own language, and asks by voice instead of calling.";

export function generateMetadata(): Metadata {
  return {
    // Absolute URLs for link previews (WhatsApp, Telegram, Slack) on whichever host serves the app.
    metadataBase: new URL(baseUrl()),
    title: TITLE,
    description: DESCRIPTION,
    applicationName: "Raasta",
    openGraph: {
      title: TITLE,
      description: DESCRIPTION,
      siteName: "Raasta",
      type: "website",
      images: [{ url: "/og.jpg", width: 1200, height: 600, alt: "Raasta: voice directions to your door in 11 Indian languages" }],
    },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: ["/og.jpg"] },
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F7F7F5",
};

const FONTS =
  "https://fonts.googleapis.com/css2?family=Noto+Sans:wght@400;700;800&family=Noto+Sans+Bengali:wght@400;700&family=Noto+Sans+Devanagari:wght@400;700&family=Noto+Sans+Gujarati:wght@400;700&family=Noto+Sans+Gurmukhi:wght@400;700&family=Noto+Sans+Kannada:wght@400;700&family=Noto+Sans+Malayalam:wght@400;700&family=Noto+Sans+Oriya:wght@400;700&family=Noto+Sans+Tamil:wght@400;700&family=Noto+Sans+Telugu:wght@400;700&display=swap";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONTS} />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <DemoBanner demo={isDemoMode()} />
        {children}
      </body>
    </html>
  );
}
