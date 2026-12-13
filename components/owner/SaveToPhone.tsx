"use client";

import { useEffect, useState } from "react";
import { linkHome, session } from "@/lib/client/account";
import PhoneLogin from "./PhoneLogin";

/** Dashboard card: keep this home on the owner's phone number, so they never need the link again. */
export default function SaveToPhone({ id, ownerKey, label }: { id: string; ownerKey: string; label: string }) {
  const [who, setWho] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState(false);

  useEffect(() => {
    const s = session();
    if (s) void linkHome({ id, key: ownerKey, label }, s).then((ok) => (ok ? setWho(s.masked) : setErr(true)));
  }, [id, ownerKey, label]);

  return (
    <section className="panel panel-pad">
      <h2 className="eyebrow">Save to your phone number</h2>
      {who ? (
        <p className="mt-2 text-[15px]">Saved to <b>{who}</b>. On any phone, open Raasta and log in with this number to get back here.</p>
      ) : open ? (
        <div className="mt-3">
          <PhoneLogin
            onCancel={() => setOpen(false)}
            onDone={async (m) => { const s = session(); if (s && (await linkHome({ id, key: ownerKey, label }, s))) setWho(m); else setErr(true); setOpen(false); }}
          />
        </div>
      ) : (
        <>
          <p className="mt-2 text-[15px] text-muted">Log in with your mobile number and this home is saved to it. No need to keep the link or the QR.</p>
          <button className="btn-secondary btn-sm mt-3 w-full" onClick={() => setOpen(true)}>Log in with phone number</button>
        </>
      )}
      {err && <p className="mt-2 text-sm text-danger-ink">Couldn&apos;t save it right now. Your owner link still works.</p>}
    </section>
  );
}
