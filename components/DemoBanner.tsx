export default function DemoBanner({ demo }: { demo: boolean }) {
  if (!demo) return null;
  return (
    <div role="status" className="bg-ink px-4 py-2 text-center text-sm font-semibold text-road">
      SARVAM_API_KEY not set, running in demo mode
    </div>
  );
}
