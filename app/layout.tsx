import type { Metadata, Viewport } from "next";
import "./globals.css";
import DemoBanner from "@/components/DemoBanner";
import { isDemoMode } from "@/lib/config";

// Read env at request time, not build time, so demo mode reflects the running container.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Raasta - directions to your door, in every language",
  description: "Speak your directions once. Every visitor hears them in their own language.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f59e0b",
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
