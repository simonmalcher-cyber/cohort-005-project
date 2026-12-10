// Fails when a commit adds a lint exemption to .oxlintrc.json: a file added
// to an override that turns a rule off, or a new ignore pattern. Exemptions
// are lint debt. The lists may shrink; they may not grow.
// Usage: node scripts/check-lint-exemptions.js
// (lint-staged passes the staged file names; they are not needed.)

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import ts from "typescript";

const CONFIG = ".oxlintrc.json";

// .oxlintrc.json is JSON with comments, which TypeScript's parser reads.
const parse = (text) => {
  const { config, error } = ts.parseConfigFileTextToJson(CONFIG, text);
  if (error)
    throw new Error(
      `${CONFIG}: ${ts.flattenDiagnosticMessageText(error.messageText, "\n")}`
    );
  return config ?? {};
};

const isOff = (setting) => {
  const level = Array.isArray(setting) ? setting[0] : setting;
  return level === "off" || level === 0 || level === "allow";
};

// Every exemption as one string: "<rule> off for <file>", "ignored: <pattern>".
const exemptions = (config) => {
  const found = new Set(
    (config.ignorePatterns ?? []).map((pattern) => `ignored: ${pattern}`)
  );
  for (const override of config.overrides ?? []) {
    for (const [rule, setting] of Object.entries(override.rules ?? {})) {
      if (!isOff(setting)) continue;
      for (const file of override.files ?? [])
        found.add(`${rule} off for ${file}`);
    }
  }
  return found;
};

const atHead = () => {
  try {
    return execFileSync("git", ["show", `HEAD:${CONFIG}`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
  } catch {
    return null;
  }
};

const before = atHead();
if (before === null) process.exit(0);

const old = exemptions(parse(before));
const added = [...exemptions(parse(readFileSync(CONFIG, "utf8")))].filter(
  (entry) => !old.has(entry)
);

if (added.length > 0) {
  console.error(`This change adds lint exemptions to ${CONFIG}:\n`);
  for (const entry of added) console.error(`  ${entry}`);
  console.error(`
Make the code pass the rule instead: split the long function, the deep
nesting, the long parameter list. Moving code into a new file is no reason to
copy the old file's exemption along with it. Removing exemptions is always
fine.`);
  process.exit(1);
}
