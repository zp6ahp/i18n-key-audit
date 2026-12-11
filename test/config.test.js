import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { loadConfig } from "../src/config.js";

test("config paths are resolved from the config file", async () => {
  const base = await mkdtemp(path.join(os.tmpdir(), "i18n-config-"));
  try {
    await mkdir(path.join(base, "src/locales"), { recursive: true });
    await writeFile(path.join(base, "src/locales/en.js"), 'export default { hello: "Hello" };\n');
    const configFile = path.join(base, "i18n-audit.config.json");
    await writeFile(configFile, JSON.stringify({
      root: "src",
      source: ["**/*.js"],
      locales: { en: "locales/en.js" },
    }));

    const config = await loadConfig({ config: configFile });
    assert.equal(config.root, path.join(base, "src"));
    assert.equal(config.locales.en, path.join(base, "src/locales/en.js"));
  } finally {
    await rm(base, { recursive: true, force: true });
  }
});
