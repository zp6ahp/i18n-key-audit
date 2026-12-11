/* Config loading and CLI overrides. */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_PATTERNS } from "./extract.js";

export const DEFAULTS = Object.freeze({
  root: ".",
  source: ["**/*.js", "**/*.html"],
  exclude: ["node_modules/**", "dist/**"],
  locales: {},
  base: "",
  patterns: DEFAULT_PATTERNS,
  allowUnused: [],
  ignoreKeys: [],
  duplicates: true,
});

function mergeList(target, value) {
  if (Array.isArray(value)) return value.slice();
  if (value == null) return target;
  return [value];
}

export async function loadConfig(options = {}) {
  let config = { ...DEFAULTS };
  let baseDir = process.cwd();

  if (options.config) {
    const file = path.resolve(options.config);
    const raw = await readFile(file, "utf8");
    config = { ...config, ...JSON.parse(raw) };
    baseDir = path.dirname(file);
  }

  if (options.root !== undefined) config.root = options.root;
  config.root = path.resolve(baseDir, config.root || ".");

  for (const key of ["source", "exclude", "allowUnused", "ignoreKeys"]) {
    if (options[key] !== undefined) config[key] = options[key];
  }
  if (options.base !== undefined) config.base = options.base;
  if (options.patterns !== undefined) config.patterns = options.patterns;
  if (options.noDuplicates) config.duplicates = false;

  for (const key of ["source", "exclude", "allowUnused", "ignoreKeys"]) {
    config[key] = mergeList([], config[key]);
  }

  const locales = {};
  for (const [code, file] of Object.entries(config.locales || {})) {
    locales[code] = path.resolve(config.root, file);
  }
  for (const item of options.locale || []) {
    const index = item.indexOf("=");
    if (index === -1) throw new Error(`--locale expects code=path, got: ${item}`);
    locales[item.slice(0, index)] = path.resolve(process.cwd(), item.slice(index + 1));
  }
  config.locales = locales;

  if (!Object.keys(config.locales).length) {
    throw new Error("No locales configured. Use --locale code=path or a config file.");
  }
  return config;
}
