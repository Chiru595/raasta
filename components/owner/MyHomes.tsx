"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { savedHomes, type SavedHome } from "@/lib/client/owner";
import { logout, session, syncHomes } from "@/lib/client/account";
import PhoneLogin from "./PhoneLogin";

/** The owner's homes, one tap back to each private dashboard. Homes made on this phone are listed
 * straight away; logging in with a phone number brings back homes saved from any phone. */
export default function MyHomes() {
  const [homes, setHomes] = useState<SavedHome[]>([]);
  const [who, setWho] = useState<string | null>(null);
  const [login, setLogin] = useState(false);

  useEffect(() => {
    setHomes(savedHomes());
    const s = session();
    setWho(s?.masked ?? null);
    if (s) void syncHomes(s).then((h) => { setHomes(h); setWho(session()?.masked ?? null); });
  }, []);

  return (
    <section className="flex flex-col gap-2 lg:max-w-md" aria-label="Your Raasta">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="eyebrow">Your Raasta</h2>
        {who && (
          <span className="text-sm text-muted">
            {who} ·{" "}
            <button className="font-medium underline underline-offset-4" onClick={async () => { await logout(); setWho(null); }}>
              Log out
            </button>
          </span>
        )}
      </div>
      {homes.slice(0, 5).map((h) => (
        <Link
          key={h.id}
          href={`/owner/${h.id}?k=${encodeURIComponent(h.key)}`}
          className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 hover:border-ink/40"
        >
          <span className="truncate font-semibold">{h.label}</span>
          <span className="shrink-0 text-sm text-muted">Open dashboard →</span>
        </Link>
      ))}
      {!who && !login && (
        <button className="rounded-xl border border-dashed border-line px-4 py-3 text-left text-[15px] hover:border-ink/40" onClick={() => setLogin(true)}>
          <b className="block">Owner? Log in with your phone number</b>
          <span className="text-muted">Your homes and owner links, on any phone. No link or QR to keep.</span>
        </button>
      )}
      {login && !who && (
        <div className="panel panel-pad">
          <PhoneLogin
            onCancel={() => setLogin(false)}
            onDone={(m) => { setWho(m); setLogin(false); setHomes(savedHomes()); }}
          />
        </div>
      )}
      {who && !homes.length && <p className="text-sm text-muted">No homes saved yet. Set one up below and it&apos;s saved to your number.</p>}
    </section>
  );
}
