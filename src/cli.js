#!/usr/bin/env node
/* CLI: i18n-audit [options] */

import { audit } from "./audit.js";
import { loadConfig } from "./config.js";
import { formatJson, formatText } from "./report.js";

const HELP = `i18n-audit — find missing, orphaned and duplicate translation keys

Usage:
  i18n-audit [options]

Options:
  --config <file>          JSON config file
  --root <dir>             Source root (default: .)
  --source <glob>          Source pattern; repeatable
  --locale <code=path>     Locale dictionary; repeatable
  --base <code>            Base locale (default: first)
  --allow-unused <glob>    Ignore unused keys matching glob; repeatable
  --ignore-key <glob>      Ignore matching keys entirely; repeatable
  --no-duplicates          Skip duplicate-key scan
  --json                   JSON output
  --check                  Exit 1 when problems are found
  --help                   Show help
  --version                Show package version
`;

function readArgs(argv) {
  const options = { locale: [], source: [], allowUnused: [], ignoreKeys: [] };
  const single = {
    "--root": "root",
    "--config": "config",
    "--base": "base",
  };
  const lists = {
    "--locale": "locale",
    "--source": "source",
    "--allow-unused": "allowUnused",
    "--ignore-key": "ignoreKeys",
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--version" || arg === "-v") options.version = true;
    else if (arg === "--json") options.json = true;
    else if (arg === "--check") options.check = true;
    else if (arg === "--no-duplicates") options.noDuplicates = true;
    else if (single[arg]) options[single[arg]] = argv[++index];
    else if (lists[arg]) options[lists[arg]].push(argv[++index]);
    else throw new Error(`Unknown option: ${arg}`);
  }

  for (const key of ["locale", "source", "allowUnused", "ignoreKeys"]) {
    if (!options[key].length) delete options[key];
  }
  return options;
}

async function main() {
  const args = readArgs(process.argv.slice(2));
  if (args.help) {
    console.log(HELP);
    return;
  }
  if (args.version) {
    const { readFile } = await import("node:fs/promises");
    const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
    console.log(pkg.version);
    return;
  }

  const config = await loadConfig(args);
  const result = await audit(config);
  console.log(args.json ? formatJson(result) : formatText(result));
  if (args.check && !result.ok) process.exit(1);
}

main().catch((error) => {
  console.error(`i18n-audit: ${error.message}`);
  process.exit(1);
});
