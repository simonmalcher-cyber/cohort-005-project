import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// The pre-commit token limit is a ratchet against HEAD: a file may not cross
// the limit, and a file already over it may not grow.

const SCRIPT = resolve(import.meta.dirname, "check-file-tokens.js");
const LIMIT_BYTES = 5000 * 4;

let repo: string;

const git = (...args: string[]) =>
  execFileSync("git", args, { cwd: repo, stdio: "ignore" });

const write = (file: string, bytes: number) =>
  writeFileSync(join(repo, file), "a".repeat(bytes));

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

const check = (...files: string[]) =>
  spawnSync(
    process.execPath,
    [SCRIPT, ...files.map((file) => join(repo, file))],
    {
      cwd: repo,
      encoding: "utf8",
    }
  );

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), "check-file-tokens-"));
  git("init", "-q");
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

describe("check-file-tokens", () => {
  it("passes a new file under the limit", () => {
    write("small.ts", 100);
    expect(check("small.ts").status).toBe(0);
  });

  it("fails a new file over the limit", () => {
    write("big.ts", LIMIT_BYTES + 4);
    const result = check("big.ts");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("big.ts");
    expect(result.stderr).toContain("pushed them over the limit");
  });

  it("fails a file the change pushes over the limit", () => {
    write("route.tsx", LIMIT_BYTES - 400);
    commit();
    write("route.tsx", LIMIT_BYTES + 400);
    expect(check("route.tsx").status).toBe(1);
  });

  it("passes an oversized file that the change shrinks", () => {
    write("route.tsx", LIMIT_BYTES * 3);
    commit();
    write("route.tsx", LIMIT_BYTES * 3 - 800);
    expect(check("route.tsx").status).toBe(0);
  });

  it("passes an oversized file that keeps its size", () => {
    write("route.tsx", LIMIT_BYTES * 3);
    commit();
    expect(check("route.tsx").status).toBe(0);
  });

  it("fails an oversized file that the change grows", () => {
    write("route.tsx", LIMIT_BYTES * 3);
    commit();
    write("route.tsx", LIMIT_BYTES * 3 + 400);
    const result = check("route.tsx");
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("already over");
    expect(result.stderr).toContain("its own ticket");
  });

  it("counts CRLF line endings as LF, so a Windows checkout does not grow", () => {
    writeFileSync(join(repo, "route.tsx"), "a\n".repeat(LIMIT_BYTES * 2));
    commit();
    writeFileSync(join(repo, "route.tsx"), "a\r\n".repeat(LIMIT_BYTES * 2));
    expect(check("route.tsx").status).toBe(0);
  });

  it("ignores the lockfile", () => {
    write("package-lock.json", LIMIT_BYTES * 2);
    expect(check("package-lock.json").status).toBe(0);
  });
});
