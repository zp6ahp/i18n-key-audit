/* Extract translation keys from JS/HTML source. */

const DEFAULT_PATTERNS = [
  String.raw`\bt\(\s*["'\x60]([^"'\x60]+)["'\x60]`,
  String.raw`data-i18n(?:-[a-z-]+)?\s*=\s*["']([^"']+)["']`,
  String.raw`data-adm(?:-aria)?\s*=\s*["']([^"']+)["']`,
];

function lineAt(source, index) {
  return source.slice(0, index).split("\n").length;
}

export function extractKeys(source, patterns = DEFAULT_PATTERNS) {
  const found = new Map();
  for (const pattern of patterns) {
    const regex = new RegExp(pattern, "g");
    let match;
    while ((match = regex.exec(source)) !== null) {
      const key = match[1];
      if (!key) continue;
      if (!found.has(key)) found.set(key, lineAt(source, match.index));
    }
  }
  return found;
}

export function compilePatterns(patterns = DEFAULT_PATTERNS) {
  return patterns.map((pattern) => new RegExp(pattern, "g"));
}

export { DEFAULT_PATTERNS };
