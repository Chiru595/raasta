import Link from "next/link";

import { DEMO_HOME_ID } from "@/lib/constants";

const STEPS = [
  { n: "1", title: "Owner speaks once", body: "Describe the way from the main road in your own language. Raasta turns it into clear steps and reads them back." },
  { n: "2", title: "Share one link", body: "Send it to the delivery rider, ambulance or house help. Paste it in delivery instructions or show the QR code." },
  { n: "3", title: "Visitor hears it in their language", body: "Step-by-step voice directions, a live map, and they can ask questions by voice instead of calling you." },
];

export default function Landing() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-6 px-4 pb-12 pt-8">
      <header className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-road-dark">
          <span aria-hidden className="inline-block h-3 w-3 rounded-full bg-road" /> Raasta · रास्ता · ರಸ್ತೆ
        </div>
        <h1 className="text-4xl font-extrabold leading-tight">
          Guide anyone to your door, in their own language.
        </h1>
        <p className="text-lg text-ink/80">
          Speak the directions once. Every visitor hears them in Hindi, Kannada, Bengali, Tamil and more, and can ask by voice instead of calling.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <Link href="/owner/new" className="btn-primary text-xl">I&apos;m an owner: set up my Raasta</Link>
        <Link href={`/r/${DEMO_HOME_ID}`} className="btn-road text-xl">Try the visitor demo</Link>
        <Link href={`/owner/${DEMO_HOME_ID}`} className="text-center text-base font-semibold underline underline-offset-4">
          See the demo owner dashboard
        </Link>
      </div>

      <section className="card flex flex-col gap-4" aria-labelledby="how">
        <h2 id="how" className="text-2xl font-extrabold">How it works</h2>
        <ol className="flex flex-col gap-4">
          {STEPS.map((s) => (
            <li key={s.n} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-road text-lg font-extrabold">{s.n}</span>
              <div>
                <h3 className="text-lg font-bold">{s.title}</h3>
                <p className="text-ink/80">{s.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <p className="text-center text-sm text-ink/60">
        Built for &ldquo;India Runs on Voice&rdquo;, everyday access for all. Voice by Sarvam AI.
      </p>
    </main>
  );
}
