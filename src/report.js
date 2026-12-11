/* Human and JSON reports. */

export function formatText(result) {
  const lines = [
    `i18n-audit: ${result.summary.locales} locales, ` +
      `${result.summary.usedKeys} used keys, ${result.summary.dictionaryKeys} dictionary keys`,
  ];

  if (result.ok) {
    lines.push("✔ no missing, orphaned or duplicate keys");
    return lines.join("\n");
  }

  lines.push(`✖ ${result.problems.length} problem(s)`);
  for (const problem of result.problems) {
    if (problem.type === "missing") {
      const where = problem.locations && problem.locations.length ? ` (${problem.locations.join(", ")})` : "";
      lines.push(`  missing   ${problem.locale}: "${problem.key}"${where}`);
    } else if (problem.type === "orphan") {
      lines.push(`  orphan    ${problem.locale}: "${problem.key}"`);
    } else if (problem.type === "duplicate") {
      lines.push(`  duplicate ${problem.locale}: "${problem.key}" ×${problem.count}`);
    }
  }
  return lines.join("\n");
}

export function formatJson(result) {
  return JSON.stringify({
    ok: result.ok,
    base: result.base,
    summary: result.summary,
    problems: result.problems,
  }, null, 2);
}
