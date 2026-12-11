# i18n-key-audit

[![checks](https://github.com/zp6ahp/i18n-key-audit/actions/workflows/ci.yml/badge.svg)](https://github.com/zp6ahp/i18n-key-audit/actions/workflows/ci.yml)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Catch missing and orphaned translations before users do.**

A small, zero-dependency CLI that compares translation keys used in JS/HTML with the keys
present in every locale file.

```text
i18n-audit: 2 locales, 211 used keys, 224 dictionary keys
✖ 3 problem(s)
  missing   ru: "checkout.title" (src/pages/checkout.js:12)
  orphan    en: "old.banner"
  duplicate en: "nav.home" ×2
```

Extracted from production multilingual projects where a missing key silently fell back to
Spanish, and an orphaned key stayed in the dictionary for months.

---

## What it checks

- **Missing** — a key is used in code/HTML but absent from a locale.
- **Orphaned** — a dictionary key is not used anywhere.
- **Duplicate** — the same flat key appears twice in one dictionary.
- **Parity** — every locale is checked against the same used-key set; the base locale is
  only a reporting reference.

Works with:

- `t("key")`, `t('key')`, `t(\`key\`)`;
- `data-i18n="key"`, `data-i18n-placeholder="key"`, any `data-i18n-*`;
- `data-adm="key"`, `data-adm-aria="key"`;
- JS dictionaries (default export) and JSON dictionaries.

---

## Install

### From GitHub

```bash
npm install -D github:zp6ahp/i18n-key-audit
npx i18n-audit --help
```

Or without installing:

```bash
npx --yes --package=github:zp6ahp/i18n-key-audit i18n-audit --help
```

### From npm

```bash
npm install -D i18n-key-audit
npx i18n-audit --help
```

---

## Quick start

Create `i18n-audit.config.json`:

```json
{
  "root": "src",
  "source": ["**/*.js", "**/*.html"],
  "exclude": ["locales/**"],
  "locales": {
    "en": "locales/en.js",
    "ru": "locales/ru.js"
  },
  "base": "en"
}
```

Run:

```bash
npx i18n-audit
npx i18n-audit --check   # exit 1 on problems
npx i18n-audit --json    # machine-readable
```

Paths inside the config are resolved relative to `root`, except `root` itself, which is
resolved from the config file location.

---

## CLI

```text
i18n-audit [options]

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
```

Example without a config:

```bash
npx i18n-audit \
  --root src \
  --source "**/*.js" \
  --source "**/*.html" \
  --locale en=locales/en.js \
  --locale ru=locales/ru.js \
  --base en
```

---

## Output

Text output is compact:

```text
i18n-audit: 2 locales, 211 used keys, 224 dictionary keys
✖ 3 problem(s)
  missing   ru: "checkout.title" (src/pages/checkout.js:12)
  orphan    en: "old.banner"
  duplicate en: "nav.home" ×2
```

JSON output:

```json
{
  "ok": false,
  "base": "en",
  "summary": {
    "locales": 2,
    "sourceFiles": 18,
    "usedKeys": 211,
    "dictionaryKeys": 224,
    "problems": 3
  },
  "problems": [
    { "type": "missing", "locale": "ru", "key": "checkout.title", "locations": ["src/pages/checkout.js:12"] }
  ]
}
```

---

## CI

```yaml
- run: npx i18n-audit --check
```

If a key is missing, the step fails and the log shows the exact source location.

---

## Config

| Option | Default | Description |
|---|---|---|
| `root` | `.` | Source root |
| `source` | `["**/*.js", "**/*.html"]` | Files to scan |
| `exclude` | `["node_modules/**", "dist/**"]` | Files to skip |
| `locales` | `{}` | `code: path` map |
| `base` | first locale | Reference locale |
| `patterns` | built-in | Custom extraction regexes |
| `allowUnused` | `[]` | Unused keys matching these globs are allowed |
| `ignoreKeys` | `[]` | Keys ignored entirely |
| `duplicates` | `true` | Scan flat dictionaries for duplicate keys |

Glob support: `*`, `**`, `?`. No brace expansion or negation.

---

## Programmatic API

```js
import { audit, loadConfig, formatText } from "i18n-key-audit";

const config = await loadConfig({ config: "i18n-audit.config.json" });
const result = await audit(config);
console.log(formatText(result));
```

Exports:

- `audit(config)` — full result;
- `loadConfig(options)` — config + CLI normalization;
- `extractKeys(source, patterns)` — key map with line numbers;
- `formatText`, `formatJson`;
- glob helpers.

---

## Limitations

- Extraction is static: dynamic keys like `t(key)` are not resolved.
- Template literals with `${...}` are ignored.
- Duplicate scan is line-based and intended for flat key-value dictionaries.
- No plural/ICU/placeholder validation.
- No translation quality checks — only key presence.

Use `ignoreKeys` for intentional dynamic keys such as `debug.*`.

---

## License

MIT. See [LICENSE](LICENSE).
