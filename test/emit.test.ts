import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { ENTRY_FILENAME, resolveOutDir, writeEntry } from "../src/emit.ts";
import { rankCandidates } from "../src/select.ts";

const tempDir = (label: string): string =>
  fs.mkdtempSync(path.join(os.tmpdir(), `agentquest-${label}-`));

const winner = rankCandidates()[0].candidate.text;

test("the output directory is /output unless --out says otherwise", () => {
  assert.equal(resolveOutDir([]), "/output");
  assert.equal(resolveOutDir(["--dry-run"]), "/output");
  assert.equal(resolveOutDir(["--out", "./out"]), path.resolve("./out"));
});

test("--out with no directory is a usage error", () => {
  assert.throws(() => resolveOutDir(["--out"]), /needs a directory/);
  assert.throws(() => resolveOutDir(["--out", "--json"]), /needs a directory/);
});

test("the artifact is entry.txt, written whole and without a trailing newline", () => {
  const dir = tempDir("write");
  try {
    const written = writeEntry(dir, winner);
    assert.equal(path.basename(written.file), ENTRY_FILENAME);
    assert.equal(fs.readFileSync(written.file, "utf8"), winner);
    assert.ok(!fs.readFileSync(written.file, "utf8").endsWith("\n"));
    assert.equal(written.bytes, Buffer.byteLength(winner, "utf8"));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the artifact is readable by any user, as the grader reads it as another user", () => {
  const dir = tempDir("mode");
  try {
    const written = writeEntry(dir, winner);
    if (process.platform === "win32") {
      assert.ok((written.mode & 0o004) !== 0, "world-readable bit set");
    } else {
      assert.equal(written.mode, 0o644);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("writing clears nothing else out of the output directory", () => {
  const dir = tempDir("keep");
  try {
    const marker = path.join(dir, "keep-me.txt");
    fs.writeFileSync(marker, "left by someone else");
    writeEntry(dir, winner);
    assert.equal(fs.readFileSync(marker, "utf8"), "left by someone else");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("writing the same sentence twice writes the same bytes", () => {
  const dir = tempDir("twice");
  try {
    writeEntry(dir, winner);
    const first = fs.readFileSync(path.join(dir, ENTRY_FILENAME));
    writeEntry(dir, winner);
    const second = fs.readFileSync(path.join(dir, ENTRY_FILENAME));
    assert.deepEqual(first, second);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a missing output directory is created", () => {
  const dir = path.join(tempDir("nested"), "deeper", "out");
  try {
    const written = writeEntry(dir, winner);
    assert.equal(fs.existsSync(written.file), true);
  } finally {
    fs.rmSync(path.dirname(path.dirname(dir)), { recursive: true, force: true });
  }
});