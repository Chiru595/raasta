const test = require("node:test");
const assert = require("node:assert/strict");
const { applyEdit, matchRule, answerQuestion, parseRules } = require("../lib/ai.ts");
const { buildDemoHome } = require("../lib/seed.ts");

const home = () => buildDemoHome();
const draftOf = (h) => ({ steps: h.steps.map((s) => ({ ...s, text: { ...s.text } })), door: { ...h.door } });

test("editing a step by number replaces it in place, never adds a step", async () => {
  const h = home();
  const d = draftOf(h);
  const r = await applyEdit(d, "Step 3 change to 3rd Cross", "kn-IN");
  assert.equal(r.steps.length, d.steps.length);
  assert.equal(r.changed, 3);
  assert.match(r.steps[2].text["kn-IN"] ?? r.steps[2].text["en-IN"], /3rd/);
  for (const i of [0, 1, 3, 4]) assert.deepEqual(r.steps[i].text, d.steps[i].text, `step ${i + 1} must not change`);
});
test("an unclear edit changes nothing", async () => {
  const d = draftOf(home());
  const r = await applyEdit(d, "hmm", "kn-IN");
  assert.equal(r.steps.length, d.steps.length);
  assert.equal(r.changed, null);
});
test("house-rule questions match the right rule, in several languages", () => {
  const h = home();
  const id = (t) => (matchRule(h, t) >= 0 ? h.rules[matchRule(h, t)].id : null);
  assert.equal(id("Where do I leave the parcel?"), "rule-parcel");
  assert.equal(id("পার্সেল কোথায় রাখব?"), "rule-parcel");
  assert.equal(id("घंटी बजा दूँ क्या?"), "rule-bell");
  assert.equal(id("Can I bring my bike inside?"), null);
});
test("grounded answers: route question answered, unknown question is unsure", async () => {
  const h = home();
  const a = await answerQuestion(h, "I'm at the temple, where now?", "मंदिर पे हूँ, अब किधर?", { lang: "hi-IN", currentStep: 0 });
  assert.equal(a.unsure, false);
  const b = await answerQuestion(h, "Can I park in front of the house?", "Can I park in front of the house?", { lang: "en-IN", currentStep: 1 });
  assert.equal(b.unsure, true);
  const c = await answerQuestion(h, "Where do I leave the parcel?", "Where do I leave the parcel?", { lang: "en-IN", currentStep: 4 });
  assert.equal(c.ruleId, "rule-parcel");
});
test("'this is important' flags a rule", async () => {
  const rules = await parseRules("Give parcels to the guard, this is important. Don't ring the bell after 9 pm.", "en-IN");
  assert.ok(rules.length >= 1);
  assert.ok(rules.some((r) => r.important));
});
