import Link from "next/link";
import Brand from "@/components/Brand";
import MyHomes from "@/components/owner/MyHomes";
import { DEMO_HOME_ID } from "@/lib/constants";
import LandingPreview from "@/components/LandingPreview";
import CyclingWord from "@/components/CyclingWord";

const HOW = [
  {
    title: "Speak the route once",
    body: "Describe the way from the main road in your own language. Raasta turns it into clear steps and reads them back to confirm.",
  },
  {
    title: "Share one link",
    body: "Paste it into delivery instructions, send it on WhatsApp, or show the QR code at the gate.",
  },
  {
    title: "Visitors hear it in their language",
    body: "Step-by-step voice directions with a live map. Questions are answered by voice, so nobody needs to call you.",
  },
];

export default function Landing() {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-37px)] max-w-md flex-col px-4 lg:max-w-6xl lg:px-10">
      <header className="flex h-16 items-center">
        <Brand />
      </header>

      <main className="flex flex-1 flex-col gap-10 pb-12 pt-6 lg:gap-16 lg:pt-12">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
          <div className="flex flex-col gap-10">
            <section className="flex flex-col gap-4">
              <h1 className="text-[34px] font-bold leading-[1.1] tracking-tight lg:text-5xl lg:leading-[1.08]">
                Directions to your door, in every visitor&apos;s language.
              </h1>
              <CyclingWord />
              <p className="text-[17px] leading-relaxed text-ink-soft lg:text-lg">
                Speak the way once. Delivery riders, ambulance drivers and house help hear it in their own
                language, and ask questions by voice instead of calling.
              </p>
            </section>

            <MyHomes />

            <section className="flex flex-col gap-3 lg:max-w-md">
              <Link href="/owner/new" className="btn-primary h-14 text-[17px]">
                I&apos;m an owner: set up my Raasta
              </Link>
              <Link href={`/r/${DEMO_HOME_ID}`} className="btn-secondary h-14 text-[17px]">
                Try the visitor demo
              </Link>
              <Link
                href={`/owner/${DEMO_HOME_ID}`}
                className="py-2 text-center text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
              >
                Open the demo owner dashboard
              </Link>
            </section>
          </div>

          <div className="lg:py-4">
            <div className="lg:hidden"><LandingPreview compact /></div>
            <div className="hidden lg:block"><LandingPreview /></div>
          </div>
        </div>

        <section aria-labelledby="how" className="flex flex-col gap-5 lg:max-w-xl">
          <h2 id="how" className="eyebrow">How it works</h2>
          <ol className="flex flex-col">
            {HOW.map((s, i) => (
              <li key={s.title} className="relative flex gap-4 pb-6 last:pb-0">
                {i < HOW.length - 1 && (
                  <span aria-hidden className="absolute left-[15px] top-9 h-[calc(100%-36px)] w-px bg-line" />
                )}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-white text-sm font-semibold">
                  {i + 1}
                </span>
                <div className="pt-1">
                  <h3 className="font-semibold">{s.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-muted">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-line py-5 text-center text-xs text-muted">
        Built for India Runs on Voice · Voice by Sarvam AI
      </footer>
    </div>
  );
}
