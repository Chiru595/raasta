export default function DemoBanner({ demo }: { demo: boolean }) {
  if (!demo) return null;
  return (
    <div role="status" className="border-b border-line bg-white px-4 py-2 text-center text-[13px] text-muted">
      <span className="mr-1.5 inline-block h-1.5 w-1.5 translate-y-[-1px] rounded-full bg-amber-500 align-middle" />
      SARVAM_API_KEY not set, running in demo mode
    </div>
  );
}
