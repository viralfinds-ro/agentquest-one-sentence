/**
 * Writing the artifact the grader reads: /output/entry.txt.
 *
 * Source: RULES.txt ("The gate") and run_completes' sandbox rules. The grader
 * runs the program on a read-only /bot with the working directory at /, then
 * reads /output as another user, so:
 *   - the file is written by absolute path, never relative to the cwd;
 *   - it is mode 0644, so any user can read it;
 *   - it is left empty of a trailing newline, so the characters written are
 *     exactly the characters gated: 1 to 240 of them;
 *   - nothing in /output is removed, renamed or chmodded, since /output itself
 *     is a mount point owned by root.
 */

import fs from "node:fs";
import path from "node:path";

export const ENTRY_FILENAME = "entry.txt";
export const ENTRY_MODE = 0o644;
export const OUTPUT_DIR_MODE = 0o755;

/** Where the artifact goes: --out <dir> when given, else the grader's /output. */
export function resolveOutDir(argv: string[], env: NodeJS.ProcessEnv = process.env): string {
  const at = argv.indexOf("--out");
  if (at >= 0) {
    const value = argv[at + 1];
    if (value === undefined || value.startsWith("--")) {
      throw new Error("--out needs a directory, as in --out ./out");
    }
    return path.resolve(value);
  }
  if (env.AGENTQUEST_OUT_DIR) return path.resolve(env.AGENTQUEST_OUT_DIR);
  return "/output";
}

export type Written = {
  file: string;
  bytes: number;
  mode: number;
};

export function writeEntry(dir: string, text: string): Written {
  fs.mkdirSync(dir, { recursive: true, mode: OUTPUT_DIR_MODE });

  const file = path.join(dir, ENTRY_FILENAME);
  fs.writeFileSync(file, text, { encoding: "utf8", mode: ENTRY_MODE });
  // writeFileSync's mode is filtered by the umask; chmod makes the artifact
  // readable by the user the grader reads it as, whatever the umask was.
  fs.chmodSync(file, ENTRY_MODE);

  const stat = fs.statSync(file);
  return { file, bytes: stat.size, mode: stat.mode & 0o777 };
}