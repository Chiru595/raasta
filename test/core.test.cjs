const test = require("node:test");
const assert = require("node:assert/strict");
const { ownerKeyOk } = require("../lib/owner.ts");
const { chunks } = require("../lib/client/speech.ts");
const { distanceM, formatDistance } = require("../lib/geo.ts");
const { toPublicHome } = require("../lib/types.ts");

test("owner key: only the right key opens a private home; demo and older homes stay open", () => {
  assert.equal(ownerKeyOk({ ownerKey: "abc123" }, "abc123"), true);
  assert.equal(ownerKeyOk({ ownerKey: "abc123" }, "abc124"), false);
  assert.equal(ownerKeyOk({ ownerKey: "abc123" }, null), false);
  assert.equal(ownerKeyOk({ ownerKey: "abc123" }, "abc1234"), false);
  assert.equal(ownerKeyOk({ isDemo: true, ownerKey: "x" }, null), true);
  assert.equal(ownerKeyOk({}, null), true);
});
test("visitors never receive the owner key", () => {
  const p = toPublicHome({ ...require("../lib/seed.ts").buildDemoHome(), ownerKey: "secret-owner-key", emergency: { active: false } });
  assert.equal(JSON.stringify(p).includes("secret-owner-key"), false);
});
test("browser voice: long text is split into short pieces with nothing lost", () => {
  const bn = "প্রধান রাস্তায় গণেশ মন্দিরের কাছে বাঁদিকে ঘুরুন। প্রায় 200 মিটার সোজা যান, বাস স্টপ পাবেন। বাস স্টপের পরে Third Cross-এ ডানদিকে ঘুরুন। নীল গেট, দোতলা, ফ্ল্যাট 204, গেটের ভেতরে বাঁদিকে লিফট।";
  for (const t of [bn, "word ".repeat(80).trim(), "ঠিক আছে?"]) {
    const out = chunks(t);
    assert.ok(out.every((p) => p.length <= 160));
    assert.equal(out.join(" ").replace(/\s+/g, " "), t.replace(/\s+/g, " ").trim());
  }
});
test("distances", () => {
  const d = distanceM({ lat: 12.9716, lng: 77.5946 }, { lat: 12.9726, lng: 77.5946 });
  assert.ok(d > 100 && d < 120);
  assert.match(formatDistance(1500), /1\.5\s?km/);
});
