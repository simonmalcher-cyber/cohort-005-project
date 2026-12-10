import { execFileSync } from "node:child_process";
import * as path from "node:path";
import * as sandcastle from "@ai-hero/sandcastle";
import { noSandbox } from "@ai-hero/sandcastle/sandboxes/no-sandbox";
import type { z } from "zod/v4";
import { claudeAgent, required, writeJson } from "../shared/common";
import { extractionPrompt } from "../shared/extraction-prompt";
import { runWithExtraction } from "../shared/run-with-extraction";
import { diffLines } from "./diff-lines";
import { reviewSchema } from "./review-schema";

const BASE_REF = required("BASE_REF");

// The agent fixes and commits, writes the verdict file, and hands back the
// findings it left. The workflow pushes the commits, posts the verdict and
// the inline comments, and marks the PR ready.
const result = await runWithExtraction({
  name: "review",
  agent: claudeAgent(),
  sandbox: noSandbox(),
  logging: { type: "stdout" },
  promptFile: path.join(import.meta.dirname, "prompt.md"),
  promptArgs: {
    PR_NUMBER: required("PR_NUMBER"),
    BRANCH: required("BRANCH"),
    BASE_REF,
  },
  output: sandcastle.Output.object({ tag: "comments", schema: reviewSchema }),
  extractionPrompt: extractionPrompt("comments", reviewSchema),
});

const git = (...args: string[]): string =>
  execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

// The diff after the agent's commits: the comments land on that.
const hunks = diffLines(git("diff", `origin/${BASE_REF}...HEAD`));
const { comments: found }: z.infer<typeof reviewSchema> = result.output;
const inDiff = ({ path: file, line }: { path: string; line: number }) =>
  hunks.get(file)?.has(line) ?? false;
const comments = found.filter(inDiff);

// GitHub refuses a comment on a line outside the diff. The verdict does not
// repeat findings, so such a comment goes into the review's body instead of
// being lost.
const offDiff = found.filter((comment) => !inDiff(comment));
for (const { path: file, line } of offDiff) {
  console.error(
    `The comment on ${file}:${line} is not in the diff: moved to the review body.`
  );
}
const body = [
  "The findings this review left for you, on their lines. The verdict is in its own comment.",
  ...offDiff.map(
    ({ path: file, line, body: text }) => `\n**\`${file}:${line}\`**\n\n${text}`
  ),
].join("\n");

// The request body for POST /repos/{owner}/{repo}/pulls/{n}/reviews. No file
// when the review left nothing: the workflow then posts no review.
if (found.length > 0) {
  writeJson("review-comments.json", {
    commit_id: git("rev-parse", "HEAD").trim(),
    event: "COMMENT",
    body,
    comments: comments.map((comment) => ({ ...comment, side: "RIGHT" })),
  });
}
