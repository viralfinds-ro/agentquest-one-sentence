import test from "node:test";
import assert from "node:assert/strict";

import { analyze } from "../src/analyze.ts";
import { CANDIDATES } from "../src/catalog.ts";
import { CRITERIA, MAX_SCORE, score } from "../src/score.ts";

const byId = (id: string): string => {
  const found = CANDIDATES.find((c) => c.id === id);
  if (found === undefined) throw new Error(`no candidate ${id}`);
  return found.text;
};

test("the criteria are weighted in the brief's order, idea first and heaviest", () => {
  assert.deepEqual(
    CRITERIA.map((c) => c.weight),
    [100, 30, 20, 15, 10]
  );
  for (let i = 1; i < CRITERIA.length; i++) {
    assert.ok(CRITERIA[i - 1].weight > CRITERIA[i].weight);
  }
  const rest = CRITERIA.slice(1).reduce((sum, c) => sum + c.weight, 0);
  assert.ok(CRITERIA[0].weight > rest, "criterion 1 alone must outweigh the rest");
  assert.equal(MAX_SCORE, 175);
});

test("the winning sentence meets every criterion", () => {
  const result = score(analyze(byId("streak-seven")));
  assert.equal(result.total, MAX_SCORE);
  assert.deepEqual(result.missed, []);
  assert.deepEqual(Object.values(result.met), [true, true, true, true, true]);
});

test("hype costs the clarity criterion", () => {
  const result = score(
    analyze("Unlock 10x viral badge mints with a seamless daily check-in funnel.")
  );
  assert.equal(result.met.clarity, false);
  assert.ok(result.missed.some((reason) => reason.includes("hype")));
});

test("a coinage costs the clarity criterion", () => {
  const result = score(analyze(byId("checkin-shards")));
  assert.equal(result.met.clarity, false);
  assert.equal(result.total, MAX_SCORE - 10);
  assert.ok(result.missed.some((reason) => reason.includes("shard")));
});

test("a cause that names no mint and no check-in fails criterion 3", () => {
  const result = score(analyze(byId("claim-window")));
  assert.equal(result.met.cause, false);
  assert.ok(result.missed.some((reason) => reason.includes("badge mint")));
});

test("a short but idea-less sentence cannot beat an idea", () => {
  const result = score(analyze("Ship faster."));
  assert.equal(result.met.idea, false);
  assert.equal(result.met.clarity, true);
  assert.equal(result.total, 10);
  assert.ok(result.missed.includes("never mentions a badge"));
  assert.ok(result.missed.includes("never mentions a check-in"));
});

test("the same text always scores the same", () => {
  const text = byId("streak-seven");
  const first = score(analyze(text));
  const second = score(analyze(text));
  assert.deepEqual(first, second);
});