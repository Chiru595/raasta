const test = require("node:test");
const assert = require("node:assert/strict");
const { matchCommand } = require("../lib/i18n.ts");
const { languageNamedIn, resolveLang } = require("../lib/languages.ts");

const commands = [
  ["Next.", "next"], ["aage", "next"], ["ಮುಂದೆ", "next"], ["ముందే.", "next"], ["తర్వాత", "next"], ["അടുത്തത്", "next"], ["ପରବର୍ତ୍ତୀ", "next"], ["पुढे", "next"],
  ["Repeat", "repeat"], ["फिर से", "repeat"], ["మళ్ళీ", "repeat"], ["വീണ്ടും", "repeat"], ["மீண்டும்", "repeat"],
  ["मागे", "back"], ["ਪਿੱਛੇ", "back"], ["আগেরটা", "back"], ["go back", "back"],
  ["ನಾನು ತಲುಪಿದೆ", "arrived"], ["வந்துவிட்டேன்", "arrived"], ["చేరుకున్నాను", "arrived"], ["હું પહોંચી ગયો", "arrived"], ["I'm here", "arrived"], ["हम पहुँच गए", "arrived"],
];
test("voice commands in every language", () => {
  for (const [u, want] of commands) assert.equal(matchCommand(u), want, u);
});
test("no false commands inside questions", () => {
  for (const u of ["Can I bring the bike", "আগে চলুন", "ముందు ఎక్కడ", "ఇల్లు ఎక్కడ ఉంది", "Where do I park?"]) assert.equal(matchCommand(u), null, u);
});
test("yes / no, including long answers to 'shall I ask the owner?'", () => {
  const yn = [["haan", "yes"], ["হ্যাঁ", "yes"], ["ಹೌದು", "yes"], ["హౌదు", "yes"], ["ಸರಿ, correct", "yes"], ["Yes, please ask the owner", "yes"], ["ok", "yes"],
    ["ना", "no"], ["नहीं", "no"], ["ಬೇಡ", "no"], ["no thanks", "no"], ["ಇಲ್ಲಿ", null], ["ఇల్లు", null]];
  for (const [u, want] of yn) assert.equal(matchCommand(u, ["yes", "no"]), want, u);
});
test("language names switch language", () => {
  assert.equal(languageNamedIn("Bangla"), "bn-IN");
  assert.equal(languageNamedIn("Tamil please"), "ta-IN");
  assert.equal(languageNamedIn("ಕನ್ನಡ"), "kn-IN");
  assert.equal(resolveLang("as-IN").code, "bn-IN"); // Assamese falls back to Bengali
});

test("reply to 'shall I ask the owner?': long yes relays, a new question does not", () => {
  const { askOwnerReply } = require("../lib/i18n.ts");
  const cases = [
    ["Yes, please ask the owner", "yes"], ["haan, unse pooch lo", "yes"], ["ಹೌದು, ಓನರ್ ಹತ್ತಿರ ಕೇಳಿ", "yes"], ["হ্যাঁ, মালিককে জিজ্ঞেস করুন", "yes"],
    ["no, it's fine, leave it", "no"], ["नहीं रहने दो", "no"], ["yes", "yes"], ["ಬೇಡ", "no"],
    ["ok, where is the lift?", null], ["Where is the lift", null], ["Can I park my bike near the gate please", null], ["", null],
  ];
  for (const [u, want] of cases) assert.equal(askOwnerReply(u), want, u);
});
