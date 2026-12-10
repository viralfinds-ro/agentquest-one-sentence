/**
 * agentquest-one-sentence — the entrypoint the grader runs.
 *
 * The task: one sentence holding the best idea for growing AgentQuest toward
 * more badge mints and more daily check-ins (RULES.txt, "The task").
 *
 * What this program does, in order:
 *   1. reads every candidate sentence in src/catalog.ts;
 *   2. reads each one the way the judge's brief does (src/analyze.ts);
 *   3. scores it against the brief's five criteria, most important first
 *      (src/score.ts), breaking a tie on the smaller text (src/select.ts);
 *   4. holds the winner to the official gate (src/gate.ts);
 *   5. writes it to /output/entry.txt, mode 0644, with no trailing newline
 *      (src/emit.ts).
 *
 * It makes no network call, reads no clock, draws nothing at random and reads
 * no file outside this repository, so its two graded runs write the same bytes.
 *
 * Usage: node main.ts [--out <dir>] [--dry-run] [--json] [--print] [--help]
 */

import path from "node:path";
import { fileURLToPath } from "node:url";

import { checkGate } from "./src/gate.ts";
import { rankCandidates } from "./src/select.ts";
import { MAX_SCORE, CRITERIA } from "./src/score.ts";
import { resolveOutDir, writeEntry } from "./src/emit.ts";

const USAGE = `agentquest-one-sentence

  node main.ts                 write /output/entry.txt (what the grader runs)
  node main.ts --out ./out     write <dir>/entry.txt locally instead
  node main.ts --dry-run       score and gate, write nothing
  node main.ts --json          print the report as JSON
  node main.ts --print         print only the chosen sentence
  node main.ts --help          this text

Exit codes: 0 the sentence was written, 1 the sentence failed the gate or the
criteria, 2 the command line or the output directory was unusable.`;

export type Report = {
  chosen: string;
  text: string;
  chars: number;
  bytes: number;
  score: number;
  max_score: number;
  gate: { ok: boolean; reasons: string[] };
  written: string | null;
  candidates: Array<{
    id: string;
    score: number;
    bytes: number;
    chosen: boolean;
    missed: string[];
  }>;
};

export function buildReport(): Report {
  const ranked = rankCandidates();
  const best = ranked[0];
  const gate = checkGate(best.candidate.text);

  return {
    chosen: best.candidate.id,
    text: best.candidate.text,
    chars: best.features.chars,
    bytes: best.features.bytes,
    score: best.score.total,
    max_score: MAX_SCORE,
    gate: { ok: gate.ok, reasons: gate.reasons },
    written: null,
    candidates: ranked.map((entry) => ({
      id: entry.candidate.id,
      score: entry.score.total,
      bytes: entry.features.bytes,
      chosen: entry.candidate.id === best.candidate.id,
      missed: entry.score.missed,
    })),
  };
}

function renderHuman(report: Report): string {
  const lines: string[] = [];
  lines.push("agentquest-one-sentence");
  lines.push("");
  lines.push("criteria (judge's brief, most important first)");
  for (const criterion of CRITERIA) {
    lines.push(`  ${String(criterion.weight).padStart(3)}  ${criterion.label}`);
  }
  lines.push("");
  lines.push("candidates");
  for (const entry of report.candidates) {
    const mark = entry.chosen ? "  <- chosen" : "";
    lines.push(
      `  ${entry.id.padEnd(18)} ${String(entry.score).padStart(3)}/${report.max_score}` +
        `  ${String(entry.bytes).padStart(3)} bytes${mark}`
    );
    if (!entry.chosen) {
      for (const reason of entry.missed) lines.push(`      - ${reason}`);
    }
  }
  lines.push("");
  lines.push(`chosen: ${report.chosen}`);
  lines.push(`text:   ${report.text}`);
  lines.push(
    `gate:   ${report.gate.ok ? "valid" : "INVALID"} (${report.chars} characters, ${report.bytes} bytes)`
  );
  for (const reason of report.gate.reasons) lines.push(`        ${reason}`);
  lines.push(`score:  ${report.score}/${report.max_score}`);
  lines.push(`wrote:  ${report.written ?? "(nothing: --dry-run or --print)"}`);
  return lines.join("\n");
}

function parse(argv: string[]): {
  out: string | null;
  dryRun: boolean;
  json: boolean;
  print: boolean;
  help: boolean;
} {
  return {
    out: argv.includes("--out") ? argv[argv.indexOf("--out") + 1] ?? null : null,
    dryRun: argv.includes("--dry-run"),
    json: argv.includes("--json"),
    print: argv.includes("--print"),
    help: argv.includes("--help") || argv.includes("-h"),
  };
}

export function run(argv: string[]): number {
  const args = parse(argv);
  if (args.help) {
    process.stdout.write(USAGE + "\n");
    return 0;
  }

  const report = buildReport();

  if (args.print) {
    process.stdout.write(report.text + "\n");
  } else if (args.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  } else {
    process.stdout.write(renderHuman(report) + "\n");
  }

  if (!report.gate.ok) {
    process.stderr.write("refusing to write: the sentence fails the gate\n");
    return 1;
  }
  if (report.score < report.max_score) {
    process.stderr.write("refusing to write: no candidate meets every criterion\n");
    return 1;
  }
  if (args.dryRun || args.print) return 0;

  try {
    const outDir = resolveOutDir(argv);
    const written = writeEntry(outDir, report.text);
    if (!args.json) {
      process.stdout.write(`wrote ${written.file} (mode 0${written.mode.toString(8)})\n`);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(
      `could not write the entry: ${message}\n` +
        "pass --out <dir> to write somewhere other than /output\n"
    );
    return 2;
  }
}

function isMain(): boolean {
  const argv1 = process.argv[1];
  if (argv1 === undefined) return false;
  return path.resolve(argv1) === path.resolve(fileURLToPath(import.meta.url));
}

if (isMain()) {
  process.exit(run(process.argv.slice(2)));
}