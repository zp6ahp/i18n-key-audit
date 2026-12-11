import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";

const run = promisify(execFile);
const cli = path.resolve("src/cli.js");

async function fixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-cli-"));
  await mkdir(path.join(root, "src/locales"), { recursive: true });
  await writeFile(path.join(root, "src/app.js"), 't("hello");');
  await writeFile(path.join(root, "src/locales/en.js"), 'export default { hello: "Hello" };\n');
  return root;
}

test("CLI returns JSON and exits 1 on problems", async () => {
  const root = await fixture();
  try {
    const json = await run(process.execPath, [cli,
      "--root", root,
      "--source", "src/**/*.js",
      "--locale", "en=" + path.join(root, "src/locales/en.js"),
      "--json",
    ]);
    const data = JSON.parse(json.stdout);
    assert.equal(data.ok, true);

    await writeFile(path.join(root, "src/app.js"), 't("hello");\nt("missing");');
    await assert.rejects(
      () => run(process.execPath, [cli,
        "--root", root,
        "--source", "src/**/*.js",
        "--locale", "en=" + path.join(root, "src/locales/en.js"),
        "--check",
      ]),
      (error) => error.code === 1 && /missing/.test(error.stdout),
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
