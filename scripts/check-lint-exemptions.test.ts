import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// Lint exemptions in .oxlintrc.json may shrink against HEAD, never grow.

const SCRIPT = resolve(import.meta.dirname, "check-lint-exemptions.js");

let repo: string;

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: repo, stdio: "ignore" });

type Config = {
  ignorePatterns?: string[];
  overrides?: { files: string[]; rules: Record<string, unknown> }[];
};

// Written with a comment, as the real file is.
const writeConfig = (config: Config) =>
  writeFileSync(
    join(repo, ".oxlintrc.json"),
    `{\n  // lint config\n${JSON.stringify(config).slice(1)}`
  );

const commit = () => {
  git("add", "-A");
  git(
    "-c",
    "user.name=t",
    "-c",
    "user.email=t@t",
    "commit",
    "-q",
    "--no-verify",
    "-m",
    "c"
  );
};

const check = () =>
  spawnSync(process.execPath, [SCRIPT, join(repo, ".oxlintrc.json")], {
    cwd: repo,
    encoding: "utf8",
  });

const longFunctions = (...files: string[]): Config => ({
  ignorePatterns: ["drizzle/**"],
  overrides: [
    { files, rules: { "max-lines-per-function": "off" } },
    { files: ["a.ts", "b.ts"], rules: { "no-console": "warn" } },
  ],
});

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "check-lint-exemptions-"));
  git("init", "-q");
  writeConfig(longFunctions("old.ts"));
  commit();
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

describe("check-lint-exemptions", () => {
  it("passes an unchanged config", () => {
    expect(check().status).toBe(0);
  });

  it("fails when a file is added to a rule that is off", () => {
    writeConfig(longFunctions("old.ts", "new.ts"));
    const result = check();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("max-lines-per-function off for new.ts");
  });

  it("fails when a new override turns a rule off", () => {
    const config = longFunctions("old.ts");
    config.overrides?.push({
      files: ["x.ts"],
      rules: { "max-depth": ["off"] },
    });
    writeConfig(config);
    expect(check().stderr).toContain("max-depth off for x.ts");
  });

  it("fails when an ignore pattern is added", () => {
    writeConfig({
      ...longFunctions("old.ts"),
      ignorePatterns: ["drizzle/**", "app/**"],
    });
    expect(check().stderr).toContain("ignored: app/**");
  });

  it("passes when an exemption is removed", () => {
    writeConfig(longFunctions());
    expect(check().status).toBe(0);
  });

  it("passes a file added to an override that does not turn a rule off", () => {
    const config = longFunctions("old.ts");
    config.overrides?.[1]?.files.push("c.ts");
    writeConfig(config);
    expect(check().status).toBe(0);
  });
});
