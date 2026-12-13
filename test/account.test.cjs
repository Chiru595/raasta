const test = require("node:test");
const assert = require("node:assert/strict");
const acct = require("../lib/account.ts");

test("phone numbers are normalised; bad ones rejected", () => {
  for (const p of ["9845012345", "98450 12345", "+91 98450-12345", "919845012345", "09845012345"]) assert.equal(acct.normalizePhone(p), "9845012345", p);
  for (const p of ["12345", "5845012345", "98450123456", "", null, "abcdefghij"]) assert.equal(acct.normalizePhone(p), null, String(p));
});

test("phone numbers are never stored in the clear", () => {
  const id = acct.phoneId("9845012345");
  assert.equal(id.includes("9845012345"), false);
  assert.equal(id, acct.phoneId("9845012345"));
  assert.notEqual(id, acct.phoneId("9845012346"));
});

test("OTP: right code logs in once; wrong, reused and brute-forced codes fail", async () => {
  const phone = "9000000001";
  const sent = await acct.sendOtp(phone);
  assert.equal(sent.ok, true);
  assert.match(sent.mockCode, /^\d{6}$/);
  const wrong = sent.mockCode === "000000" ? "111111" : "000000";
  assert.deepEqual(await acct.verifyOtp(phone, wrong), { ok: false, reason: "wrong" });
  const good = await acct.verifyOtp(phone, sent.mockCode);
  assert.equal(good.ok, true);
  assert.equal(good.masked.endsWith("0001"), true);
  assert.equal((await acct.verifyOtp(phone, sent.mockCode)).ok, false, "a code works only once");

  const p2 = "9000000002";
  const s2 = await acct.sendOtp(p2);
  const bad = s2.mockCode === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) await acct.verifyOtp(p2, bad);
  assert.deepEqual(await acct.verifyOtp(p2, s2.mockCode), { ok: false, reason: "locked" }, "locked after 5 wrong tries");
});

test("OTP sends are rate limited", async () => {
  const phone = "9000000003";
  for (let i = 0; i < 5; i++) assert.equal((await acct.sendOtp(phone)).ok, true);
  assert.deepEqual(await acct.sendOtp(phone), { ok: false, reason: "rate" });
});

test("sessions and saved homes", async () => {
  const phone = "9000000004";
  const { mockCode } = await acct.sendOtp(phone);
  const v = await acct.verifyOtp(phone, mockCode);
  const req = (t) => new Request("http://x/api/auth/homes", { headers: t ? { "x-raasta-session": t } : {} });
  const s = await acct.sessionFrom(req(v.token));
  assert.ok(s);
  assert.equal(await acct.sessionFrom(req("forged-token")), null);
  assert.equal(await acct.sessionFrom(req(null)), null);
  await acct.linkHomeToAccount(s.pid, "home-a");
  await acct.linkHomeToAccount(s.pid, "home-b");
  await acct.linkHomeToAccount(s.pid, "home-a");
  assert.deepEqual(await acct.accountHomes(s.pid), ["home-b", "home-a"]);
  await acct.endSession(req(v.token));
  assert.equal(await acct.sessionFrom(req(v.token)), null, "logged out");
});
