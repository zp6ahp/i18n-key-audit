/* Audit used keys against locale dictionaries. */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { walk } from "./files.js";
import { compilePatterns, extractKeys } from "./extract.js";
import { duplicateKeys, loadDictionary } from "./dictionaries.js";
import { matchesAny } from "./glob.js";

function usageFor(used, key) {
  return (used.get(key) || []).slice(0, 3);
}

function isIgnored(key, patterns) {
  return matchesAny(key, patterns);
}

export async function audit(config) {
  const sources = await walk(config.root, config.source, config.exclude);
  const patterns = compilePatterns(config.patterns);
  const used = new Map();

  for (const file of sources) {
    const source = await readFile(path.join(config.root, file), "utf8");
    for (const [key, line] of extractKeys(source, patterns)) {
      if (!used.has(key)) used.set(key, []);
      used.get(key).push(file + ":" + line);
    }
  }

  const locales = {};
  for (const [code, file] of Object.entries(config.locales)) {
    const dictionary = await loadDictionary(file);
    locales[code] = {
      file,
      keys: new Set(Object.keys(dictionary)),
      duplicates: config.duplicates === false ? [] : await duplicateKeys(file),
    };
  }

  const base = config.base || Object.keys(locales)[0];
  if (!base || !locales[base]) throw new Error("A valid base locale is required");

  const problems = [];
  const usedKeys = [...used.keys()].filter((key) => !isIgnored(key, config.ignoreKeys));
  const allKeys = new Set();
  for (const locale of Object.values(locales)) {
    for (const key of locale.keys) allKeys.add(key);
  }

  for (const [code, locale] of Object.entries(locales)) {
    for (const key of usedKeys) {
      if (!locale.keys.has(key)) {
        problems.push({ type: "missing", locale: code, key, locations: usageFor(used, key) });
      }
    }

    for (const key of locale.keys) {
      if (isIgnored(key, config.ignoreKeys)) continue;
      if (used.has(key) || matchesAny(key, config.allowUnused) || matchesAny(key, config.ignoreKeys)) continue;
      problems.push({ type: "orphan", locale: code, key });
    }

    for (const duplicate of locale.duplicates) {
      problems.push({ type: "duplicate", locale: code, key: duplicate.key, count: duplicate.count, file: locale.file });
    }
  }

  problems.sort((a, b) =>
    a.type.localeCompare(b.type) ||
    (a.locale || "").localeCompare(b.locale || "") ||
    a.key.localeCompare(b.key));

  return {
    ok: problems.length === 0,
    config,
    base,
    sources,
    used,
    usedKeys,
    allKeys,
    locales,
    problems,
    summary: {
      locales: Object.keys(locales).length,
      sourceFiles: sources.length,
      usedKeys: usedKeys.length,
      dictionaryKeys: allKeys.size,
      problems: problems.length,
    },
  };
}
