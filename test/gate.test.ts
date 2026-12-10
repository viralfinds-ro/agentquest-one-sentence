import test from "node:test";
import assert from "node:assert/strict";

import { checkGate, countBytes, countChars, GATE_MAX_CHARS } from "../src/gate.ts";

test("the gate accepts a sentence inside its bounds", () => {
  const result = checkGate("Make the daily check-in the only way to advance a badge.");
  assert.equal(result.ok, true);
  assert.deepEqual(result.reasons, []);
  assert.ok(result.chars > 0 && result.chars <= GATE_MAX_CHARS);
});

test("the gate refuses empty text and text that is only white space", () => {
  assert.equal(checkGate("").ok, false);
  assert.equal(checkGate("   ").ok, false);
  assert.equal(checkGate("\n\t ").ok, false);
  assert.match(checkGate("   ").reasons.join(" "), /only white space/);
});

test("the gate holds the exact 240 character ceiling", () => {
  const atLimit = "a".repeat(GATE_MAX_CHARS);
  const overLimit = "a".repeat(GATE_MAX_CHARS + 1);
  assert.equal(checkGate(atLimit).ok, true);
  assert.equal(checkGate(atLimit).chars, GATE_MAX_CHARS);
  assert.equal(checkGate(overLimit).ok, false);
  assert.match(checkGate(overLimit).reasons.join(" "), /over the 240 maximum/);
});

test("characters are counted by code point, bytes by UTF-8", () => {
  assert.equal(countChars("🏅"), 1);
  assert.equal(countChars("é"), 1);
  assert.equal(countBytes("é"), 2);
  assert.equal(countBytes("🏅"), 4);
});

test("the gate refuses a lone surrogate, which is not valid UTF-8", () => {
  const result = checkGate("badge \ud800 here");
  assert.equal(result.ok, false);
  assert.match(result.reasons.join(" "), /lone surrogate/);
});

test("a paired surrogate is valid and counted once", () => {
  assert.equal(checkGate("Badge 🏅 for returning.").ok, true);
  assert.equal(countChars("Badge 🏅 for returning."), 22);
});