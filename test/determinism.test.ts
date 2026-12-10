/**
 * run_deterministic: the grader runs the program twice and its two runs must
 * match. These tests run the real entrypoint twice, as the grader does, and
 * compare the artifacts byte for byte.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { ENTRY_FILENAME } from "../src/emit.ts";

const MAIN = fileURLToPath(new URL("../main.ts", import.meta.url));

const tempDir = (label: string): string =>
  fs.mkdtempSync(path.join(os.tmpdir(), `agentquest-${label}-`));

const runProgram = (dir: string): string => {
  const result = spawnSync(process.execPath, [MAIN, "--out", dir], {
    encoding: "utf8",
    env: { ...process.env, AGENTQUEST_OUT_DIR: "" },
  });
  assert.equal(result.status, 0, `exit ${result.status}\n${result.stdout}\n${result.stderr}`);
  return result.stdout;
};

test("two runs write the same bytes, in different directories", () => {
  const first = tempDir("run-a");
  const second = tempDir("run-b");
  try {
    runProgram(first);
    runProgram(second);
    const a = fs.readFileSync(path.join(first, ENTRY_FILENAME));
    const b = fs.readFileSync(path.join(second, ENTRY_FILENAME));
    assert.ok(a.length > 0);
    assert.deepEqual(a, b);
  } finally {
    fs.rmSync(first, { recursive: true, force: true });
    fs.rmSync(second, { recursive: true, force: true });
  }
});

test("two runs print the same report", () => {
  const first = tempDir("out-a");
  const second = tempDir("out-b");
  try {
    const a = runProgram(first);
    const b = runProgram(second);
    // The two reports differ only in the directory each one names.
    assert.equal(a.replaceAll(first, "<out>"), b.replaceAll(second, "<out>"));
  } finally {
    fs.rmSync(first, { recursive: true, force: true });
    fs.rmSync(second, { recursive: true, force: true });
  }
});

test("a rerun over an existing artifact replaces it with the same bytes", () => {
  const dir = tempDir("rerun");
  try {
    runProgram(dir);
    const first = fs.readFileSync(path.join(dir, ENTRY_FILENAME));
    runProgram(dir);
    const second = fs.readFileSync(path.join(dir, ENTRY_FILENAME));
    assert.deepEqual(first, second);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--dry-run and --json write nothing", () => {
  const dir = tempDir("dry");
  try {
    const result = spawnSync(process.execPath, [MAIN, "--out", dir, "--dry-run", "--json"], {
      encoding: "utf8",
    });
    assert.equal(result.status, 0);
    assert.equal(fs.existsSync(path.join(dir, ENTRY_FILENAME)), false);
    const report = JSON.parse(result.stdout);
    assert.equal(report.written, null);
    assert.equal(report.gate.ok, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--print prints only the sentence, with one newline", () => {
  const result = spawnSync(process.execPath, [MAIN, "--print"], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.equal(result.stdout.endsWith("\n"), true);
  assert.equal(result.stdout.trim().split("\n").length, 1);
});