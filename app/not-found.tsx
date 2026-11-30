import Link from "next/link";
import Brand from "@/components/Brand";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col px-4">
      <header className="flex h-16 items-center"><Brand /></header>
      <main className="flex flex-1 flex-col items-start justify-center gap-3">
        <p className="eyebrow">Not found</p>
        <h1 className="text-2xl font-bold tracking-tight">This Raasta link doesn&apos;t exist.</h1>
        <p className="text-muted">Ask the person who sent it for a fresh link.</p>
        <Link href="/" className="btn-primary mt-2">Go to home</Link>
      </main>
    </div>
  );
}
