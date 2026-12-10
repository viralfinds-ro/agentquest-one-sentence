/**
 * The entry's own contract, checked end to end: the sentence this repository
 * would hand the grader is one sentence, inside the gate, and meets every
 * criterion the brief publishes.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { buildReport } from "../main.ts";
import { GATE_MAX_CHARS, GATE_MIN_CHARS } from "../src/gate.ts";

const report = buildReport();

test("the entry passes the official gate", () => {
  assert.equal(report.gate.ok, true);
  assert.deepEqual(report.gate.reasons, []);
});

test("the entry is inside 1 to 240 characters", () => {
  assert.ok(report.chars >= GATE_MIN_CHARS);
  assert.ok(report.chars <= GATE_MAX_CHARS);
  assert.ok(report.chars > 100, "long enough to carry a cause");
});

test("the entry is one sentence on one line", () => {
  assert.equal(report.text.includes("\n"), false);
  assert.equal(report.text.includes("\r"), false);
  assert.equal(report.text.endsWith("."), true);
  assert.equal(report.text.match(/[.!?]/g)?.length, 1);
});

test("the entry meets every criterion the judge is briefed with", () => {
  assert.equal(report.score, report.max_score);
});

test("the entry names the badge and the check-in", () => {
  assert.match(report.text.toLowerCase(), /\bbadges?\b/);
  assert.match(report.text.toLowerCase(), /\bcheck[- ]?ins?\b/);
});

test("exactly one candidate is chosen, and the report is stable", () => {
  const chosen = report.candidates.filter((entry) => entry.chosen);
  assert.equal(chosen.length, 1);
  assert.equal(chosen[0].id, report.chosen);
  assert.deepEqual(buildReport(), report);
});