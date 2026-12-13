// Loads the app's TypeScript (with "@/..." imports) under Node's built-in test runner, no extra deps.
// Tests run in forced demo mode, so no Sarvam calls (and no credits) are ever made.
process.env.RAASTA_FORCE_DEMO = "1";
process.env.DATA_DIR = require("path").join(require("os").tmpdir(), `raasta-test-${process.pid}`);
const Module = require("module");
const path = require("path");
const fs = require("fs");
const ts = require("typescript");
const root = path.join(__dirname, "..");
const resolve = Module._resolveFilename;
Module._resolveFilename = function (req, parent, ...rest) {
  if (req.startsWith("@/")) req = path.join(root, req.slice(2));
  if ((req.startsWith(".") || req.startsWith("/")) && !path.extname(req)) {
    const base = path.resolve(parent ? path.dirname(parent.filename) : root, req);
    for (const ext of [".ts", ".tsx"]) if (fs.existsSync(base + ext)) return base + ext;
  }
  return resolve.call(this, req, parent, ...rest);
};
for (const ext of [".ts", ".tsx"]) {
  require.extensions[ext] = (m, file) => {
    const out = ts.transpileModule(fs.readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
      fileName: file,
    }).outputText;
    m._compile(out, file);
  };
}
