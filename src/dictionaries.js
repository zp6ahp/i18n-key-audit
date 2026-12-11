/* Load JS/JSON dictionaries and find duplicate flat keys. */

import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import path from "node:path";

export async function loadDictionary(file) {
  const ext = path.extname(file).toLowerCase();
  if (ext === ".json") {
    return JSON.parse(await readFile(file, "utf8"));
  }

  const module = await import(pathToFileURL(file).href + "?audit=" + Date.now());
  const value = module.default || module.messages || module.T || module;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`Dictionary ${file} must export an object`);
  }
  return value;
}

export async function duplicateKeys(file) {
  let text;
  try { text = await readFile(file, "utf8"); } catch (error) { return []; }
  const counts = new Map();
  const regex = /^\s*(?:"([^"]+)"|'([^']+)'|([A-Za-z_$][\w$.-]*))\s*:/gm;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const key = match[1] || match[2] || match[3];
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts].filter(([, count]) => count > 1).map(([key, count]) => ({ key, count }));
}
