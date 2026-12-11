/* Minimal glob matching with *, ** and ?. */

function escape(value) {
  return value.replace(/[|\\{}()[\]^$+?.]/g, "\\$&");
}

export function globToRegExp(pattern) {
  const input = String(pattern || "").replace(/\\/g, "/").replace(/^\.\//, "");
  let source = "^";

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    const next = input[index + 1];

    if (char === "*" && next === "*") {
      const after = input[index + 2];
      if (after === "/") {
        source += "(?:.*/)?";
        index += 2;
      } else {
        source += ".*";
        index += 1;
      }
      continue;
    }
    if (char === "*") { source += "[^/]*"; continue; }
    if (char === "?") { source += "[^/]"; continue; }
    source += escape(char);
  }

  source += "$";
  return new RegExp(source);
}

export function matchesGlob(file, pattern) {
  return globToRegExp(pattern).test(String(file).replace(/\\/g, "/").replace(/^\.\//, ""));
}

export function matchesAny(file, patterns) {
  return (patterns || []).some((pattern) => matchesGlob(file, pattern));
}
