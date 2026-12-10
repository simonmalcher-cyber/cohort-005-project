// Fails when a commit makes a file too big for an agent to read and edit in
// one go. Tokens are estimated as bytes / 4, which is close enough for code.
// Usage: node scripts/check-file-tokens.js <file>...
//
// It is a ratchet, measured against HEAD:
// - a file that was under the limit (or is new) must stay under it;
// - a file that was already over the limit may change, but must not grow.
// So a small change to an old, oversized file commits without a refactor,
// and the oversized files only ever shrink.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { relative } from "node:path";

const MAX_TOKENS = 5000;
const BYTES_PER_TOKEN = 4;

// Generated files that nobody edits by hand, and workflow files, which
// GitHub reads as one file each and which cannot be split.
const IGNORED = [
  /(^|\/)package-lock\.json$/,
  /^drizzle\//,
  /^\.github\/workflows\/[^/]+\.yml$/,
];

const isBinary = (contents) => contents.subarray(0, 8000).includes(0);
// Counted with LF line endings: a Windows checkout has CRLF on disk and LF
// in HEAD, and the ratchet must compare like with like.
const tokensOf = (contents) =>
  Math.ceil(
    contents.toString("latin1").replaceAll("\r\n", "\n").length /
      BYTES_PER_TOKEN
  );

// The file's size in HEAD, or null when HEAD has no such file.
const tokensAtHead = (file) => {
  try {
    const contents = execFileSync("git", ["show", `HEAD:${file}`], {
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "ignore"],
    });
    return tokensOf(contents);
  } catch {
    return null;
  }
};

const failures = process.argv
  .slice(2)
  .map((file) => relative(process.cwd(), file).replaceAll("\\", "/"))
  .filter((file) => !IGNORED.some((pattern) => pattern.test(file)))
  .map((file) => ({ file, contents: readFileSync(file) }))
  .filter(({ contents }) => !isBinary(contents))
  .map(({ file, contents }) => ({
    file,
    tokens: tokensOf(contents),
    before: tokensAtHead(file),
  }))
  .filter(({ tokens }) => tokens > MAX_TOKENS)
  .filter(
    ({ tokens, before }) =>
      before === null || before <= MAX_TOKENS || tokens > before
  );

const grown = failures.filter(
  ({ before }) => before !== null && before > MAX_TOKENS
);
const crossed = failures.filter(
  ({ before }) => before === null || before <= MAX_TOKENS
);

if (crossed.length > 0) {
  console.error(`These files are now over ${MAX_TOKENS} tokens (bytes / 4):\n`);
  for (const { file, tokens } of crossed) {
    console.error(`  ${file}: ~${tokens} tokens`);
  }
  console.error(`
Your change pushed them over the limit. Put the code you added in its own
file instead: a new component in app/components/, new behaviour in a module
under app/modules/ (see app/modules/README.md), a new test file split by the
behaviour under test. Do not delete code or squash it onto fewer lines.
`);
}

if (grown.length > 0) {
  console.error(
    `These files were already over ${MAX_TOKENS} tokens, and your change makes them bigger:\n`
  );
  for (const { file, tokens, before } of grown) {
    console.error(`  ${file}: ~${before} → ~${tokens} tokens`);
  }
  console.error(`
Leave them at their old size or smaller. Put the code you added in a new
file and import it. Splitting the rest of the file is not part of your
change: it is its own ticket.
`);
}

if (failures.length > 0) {
  console.error("When you are done, run `npm run check` and commit again.");
  process.exit(1);
}
