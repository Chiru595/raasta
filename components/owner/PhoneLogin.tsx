"use client";

import { useState } from "react";
import { requestOtp, verifyOtp } from "@/lib/client/account";

/** Phone number + one-time code. This build shows a mock code on screen instead of sending an SMS. */
export default function PhoneLogin({ onDone, onCancel }: { onDone: (masked: string) => void; onCancel?: () => void }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [mock, setMock] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const send = async () => {
    setBusy(true); setErr(null);
    const r = await requestOtp(phone);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setMock(r.mockCode); setCode("");
  };
  const verify = async () => {
    setBusy(true); setErr(null);
    const r = await verifyOtp(phone, code);
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    onDone(r.masked);
  };

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => { e.preventDefault(); if (!busy) void (mock ? verify() : send()); }}
    >
      {!mock ? (
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold">Mobile number</span>
          <div className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 focus-within:border-ink">
            <span className="text-muted">+91</span>
            <input
              className="h-12 w-full bg-transparent text-[17px] outline-none"
              type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98450 12345"
              value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Mobile number" autoFocus
            />
          </div>
        </label>
      ) : (
        <>
          <div className="rounded-xl border border-dashed border-accent bg-accent-soft px-4 py-3 text-[15px]" role="status">
            <span className="block text-sm text-muted">Demo OTP (no SMS is sent in this build)</span>
            <b className="text-2xl tracking-[0.3em]" data-testid="mock-otp">{mock}</b>
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Enter the 6-digit code sent to +91 {phone.replace(/\D/g, "").slice(-10)}</span>
            <input
              className="h-12 rounded-xl border border-line bg-white px-3 text-center text-[22px] tracking-[0.4em] outline-none focus:border-ink"
              inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} autoFocus
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} aria-label="One-time code"
            />
          </label>
        </>
      )}
      {err && <p className="text-sm font-medium text-danger-ink" role="alert">{err}</p>}
      <button className="btn-primary h-12" disabled={busy || (mock ? code.length !== 6 : phone.replace(/\D/g, "").length < 10)}>
        {busy ? "Please wait…" : mock ? "Verify and log in" : "Send code"}
      </button>
      <div className="flex justify-between text-sm">
        {mock ? (
          <button type="button" className="font-medium text-muted underline underline-offset-4" onClick={() => { setMock(null); setErr(null); }}>
            Change number
          </button>
        ) : <span />}
        {onCancel && (
          <button type="button" className="font-medium text-muted underline underline-offset-4" onClick={onCancel}>Cancel</button>
        )}
      </div>
    </form>
  );
}
