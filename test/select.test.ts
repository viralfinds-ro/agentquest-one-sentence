import test from "node:test";
import assert from "node:assert/strict";

import type { Candidate } from "../src/catalog.ts";
import { pickBest, rankCandidates } from "../src/select.ts";

const WINNER_ID = "streak-seven";

const winnerText = (): string => {
  const ranked = rankCandidates();
  const found = ranked.find((entry) => entry.candidate.id === WINNER_ID);
  if (found === undefined) throw new Error("candidate missing from the rank");
  return found.candidate.text;
};

test("the best candidate is the streak badge", () => {
  assert.equal(pickBest().candidate.id, WINNER_ID);
});

test("every candidate is ranked, best score first", () => {
  const ranked = rankCandidates();
  assert.equal(ranked.length, 4);
  for (let i = 1; i < ranked.length; i++) {
    assert.ok(ranked[i - 1].score.total >= ranked[i].score.total);
  }
  assert.equal(new Set(ranked.map((entry) => entry.candidate.id)).size, ranked.length);
});

test("equal scores break on the smaller text, as the competition does", () => {
  const base = winnerText();
  const padded: Candidate = {
    id: "a-padded",
    idea: "the same idea, spelled out with one more word",
    text: base.replace("the only way", "the one and only way"),
  };
  const short: Candidate = {
    id: "b-short",
    idea: "the same idea",
    text: base,
  };

  const ranked = rankCandidates([padded, short]);
  assert.equal(ranked[0].score.total, ranked[1].score.total, "the two are equally scored");
  assert.ok(ranked[0].features.bytes < ranked[1].features.bytes);
  assert.equal(ranked[0].candidate.id, "b-short");
  assert.equal(pickBest([padded, short]).candidate.id, "b-short");
});

test("equal scores and equal bytes break on the declared order", () => {
  const text = winnerText();
  const late: Candidate = { id: "z-later", idea: "the same idea", text };
  const early: Candidate = { id: "a-earlier", idea: "the same idea", text };

  const ranked = rankCandidates([late, early]);
  assert.deepEqual(
    ranked.map((entry) => entry.candidate.id),
    ["a-earlier", "z-later"]
  );
});

test("ranking the same catalog twice gives the same order", () => {
  const first = rankCandidates().map((entry) => `${entry.candidate.id}:${entry.score.total}`);
  const second = rankCandidates().map((entry) => `${entry.candidate.id}:${entry.score.total}`);
  assert.deepEqual(first, second);
});

test("an empty catalog is refused rather than guessed at", () => {
  assert.throws(() => pickBest([]), /no candidates/);
});