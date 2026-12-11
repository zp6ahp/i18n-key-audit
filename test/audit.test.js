import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { audit } from "../src/audit.js";
import { loadConfig } from "../src/config.js";
import { extractKeys } from "../src/extract.js";

async function fixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-audit-"));
  await mkdir(path.join(root, "src/locales"), { recursive: true });
  await writeFile(path.join(root, "src/app.js"), 't("hello");\nt("onlyEn");');
  await writeFile(path.join(root, "src/index.html"), '<h1 data-i18n="title"></h1>');
  await writeFile(path.join(root, "src/locales/en.js"), 'export default { hello: "Hello", title: "Title", onlyEn: "Only", unused: "Unused" };\n');
  await writeFile(path.join(root, "src/locales/ru.js"), 'export default { hello: "Привет", title: "Заголовок", onlyRu: "Только" };\n');
  return root;
}

test("extracts t() and data-i18n keys with line numbers", () => {
  const keys = extractKeys('t("hello");\n<div data-i18n="title"></div>');
  assert.deepEqual([...keys.keys()].sort(), ["hello", "title"]);
  assert.equal(keys.get("hello"), 1);
  assert.equal(keys.get("title"), 2);
});

test("audit reports missing, orphan and duplicate keys", async () => {
  const root = await fixture();
  try {
    const config = await loadConfig({
      root,
      source: ["src/**/*.js", "src/**/*.html"],
      exclude: ["src/locales/**"],
      locale: ["en=" + path.join(root, "src/locales/en.js"), "ru=" + path.join(root, "src/locales/ru.js")],
      base: "en",
    });
    const result = await audit(config);
    assert.equal(result.ok, false);
    assert.ok(result.problems.some((p) => p.type === "missing" && p.locale === "ru" && p.key === "onlyEn"));
    assert.ok(result.problems.some((p) => p.type === "orphan" && p.locale === "en" && p.key === "unused"));
    assert.ok(result.problems.some((p) => p.type === "orphan" && p.locale === "ru" && p.key === "onlyRu"));
    assert.equal(result.summary.usedKeys, 3);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("allowUnused and ignoreKeys suppress expected noise", async () => {
  const root = await fixture();
  try {
    const config = await loadConfig({
      root,
      source: ["src/**/*.js", "src/**/*.html"],
      exclude: ["src/locales/**"],
      locale: ["en=" + path.join(root, "src/locales/en.js"), "ru=" + path.join(root, "src/locales/ru.js")],
      allowUnused: ["unused"],
      ignoreKeys: ["onlyEn", "onlyRu"],
    });
    const result = await audit(config);
    assert.equal(result.ok, true);
    assert.ok(!result.problems.some((p) => p.key === "onlyEn"));
    assert.ok(!result.problems.some((p) => p.key === "onlyRu"));
    assert.ok(!result.problems.some((p) => p.key === "unused"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("duplicate scanner reports repeated flat keys", async () => {
  const root = await fixture();
  try {
    await writeFile(path.join(root, "src/locales/en.js"), `export default {
  hello: "Hello",
  hello: "Hi",
  title: "Title"
};
`);
    const config = await loadConfig({
      root,
      source: ["src/**/*.js", "src/**/*.html"],
      exclude: ["src/locales/**"],
      locale: ["en=" + path.join(root, "src/locales/en.js"), "ru=" + path.join(root, "src/locales/ru.js")],
    });
    const result = await audit(config);
    assert.ok(result.problems.some((p) => p.type === "duplicate" && p.key === "hello" && p.count === 2));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("JSON dictionaries are supported", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "i18n-json-"));
  try {
    await mkdir(path.join(root, "src/locales"), { recursive: true });
    await writeFile(path.join(root, "src/app.js"), 't("hello");');
    await writeFile(path.join(root, "src/locales/en.json"), JSON.stringify({ hello: "Hello" }));
    await writeFile(path.join(root, "src/locales/ru.json"), JSON.stringify({ hello: "Привет" }));
    const config = await loadConfig({
      root,
      source: ["src/**/*.js"],
      exclude: ["src/locales/**"],
      locale: ["en=" + path.join(root, "src/locales/en.json"), "ru=" + path.join(root, "src/locales/ru.json")],
    });
    const result = await audit(config);
    assert.equal(result.ok, true);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
