// Static "what the visitor sees" preview for the landing page. Purely presentational.
export default function LandingPreview({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`mx-auto w-full rounded-[36px] border border-line bg-[#EFEFEB] p-3 shadow-[0_24px_60px_-20px_rgba(17,17,17,0.25)] ring-1 ring-black/5 ${
        compact ? "max-w-[300px]" : "max-w-[340px]"
      }`}
      role="img"
      aria-label="Preview of the visitor screen: step 3 of 5 in Bengali with the owner's Kannada original and a hold-to-talk button"
    >
      <div className="relative overflow-hidden rounded-[26px] bg-canvas px-3 pb-5 pt-3">
        <div className="mx-auto mb-3 h-1.5 w-16 rounded-full bg-black/10" aria-hidden />
        <div className="rounded-2xl border border-line bg-white shadow-sm">
          <div className="flex gap-1 px-4 pt-4" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-1 flex-1 rounded-full ${i < 3 ? "bg-accent" : "bg-line"}`} />
            ))}
          </div>
          <div className="px-4 pb-4 pt-3">
            <p className="eyebrow" lang="bn">ধাপ 3 / 5</p>
            <p className={`mt-2 font-semibold leading-snug tracking-tight ${compact ? "text-[20px]" : "text-[23px]"}`} lang="bn">
              বাস স্টপের পরে, Third Cross-এ ডানদিকে ঘুরুন।
            </p>
            <div className="mt-3 border-t border-line pt-3">
              <p className="text-xs text-muted" lang="bn">মালিকের কথা</p>
              <p className="mt-0.5 text-[14px] text-ink-soft" lang="kn">ಬಸ್ ಸ್ಟಾಪ್ ನಂತರ ಥರ್ಡ್ ಕ್ರಾಸ್‌ಗೆ ಬಲಕ್ಕೆ ತಿರುಗಿ.</p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center gap-2.5">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink text-white shadow-lg">
            <span className="flex h-6 items-center gap-[3px]" aria-hidden>
              {[0, 1, 2, 3, 4].map((i) => (
                <span
                  key={i}
                  className="h-full w-[3px] origin-center rounded-full bg-white motion-safe:animate-wave"
                  style={{ animationDelay: `${i * 0.12}s`, transform: `scaleY(${[0.4, 0.7, 1, 0.65, 0.4][i]})` }}
                />
              ))}
            </span>
          </span>
          <p className="text-sm font-medium" lang="bn">জিজ্ঞেস করতে চেপে ধরুন</p>
        </div>
      </div>
    </div>
  );
}
