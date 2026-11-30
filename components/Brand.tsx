import Link from "next/link";

export function BrandMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="9" fill="#111111" />
      <path d="M9 23c3-1 4-4 7-6s5-4 6-8" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeDasharray="0.1 4.2" />
      <circle cx="22.5" cy="9" r="3" fill="#0B7A5E" stroke="#fff" strokeWidth="1.5" />
      <circle cx="9" cy="23" r="2" fill="#fff" />
    </svg>
  );
}

export default function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 font-semibold tracking-tight">
      <BrandMark />
      <span className="text-[17px]">Raasta</span>
    </Link>
  );
}
