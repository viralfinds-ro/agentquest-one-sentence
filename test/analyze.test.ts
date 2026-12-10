import test from "node:test";
import assert from "node:assert/strict";

import { analyze, causeClause } from "../src/analyze.ts";
import { CANDIDATES } from "../src/catalog.ts";

const winner = CANDIDATES.find((c) => c.id === "streak-seven");
if (winner === undefined) throw new Error("catalog lost the streak-seven candidate");

test("the winning sentence reads as one idea tied to badges and check-ins", () => {
  const features = analyze(winner.text);
  assert.equal(features.mentionsBadge, true);
  assert.equal(features.mentionsCheckIn, true);
  assert.equal(features.mentionsMint, true);
  assert.equal(features.buildableVerb, "make");
  assert.equal(features.hasCause, true);
  assert.equal(features.causeNamesOutcome, true);
  assert.equal(features.singleSentence, true);
  assert.equal(features.singleIdea, true);
  assert.ok(features.wordCount <= 45, `${features.wordCount} words`);
  assert.deepEqual(features.hypeTerms, []);
  assert.deepEqual(features.inventedTerms, []);
});

test("the cause clause is what follows the first 'so'", () => {
  assert.equal(
    causeClause("do a thing, so people return."),
    "people return"
  );
  assert.equal(causeClause("no connector here."), "");
});

test("hype is read as hype", () => {
  const features = analyze(
    "Unlock 10x viral growth with a revolutionary, seamless daily funnel."
  );
  assert.ok(features.hypeTerms.includes("unlock"));
  assert.ok(features.hypeTerms.includes("10x"));
  assert.ok(features.hypeTerms.includes("viral"));
});

test("a coinage is read as jargon", () => {
  const features = analyze("Mint one badge shard at every check-in.");
  assert.deepEqual(features.inventedTerms, ["shard"]);
});

test("two sentences are not one sentence", () => {
  assert.equal(analyze("Mint a badge. Then check in daily.").singleSentence, false);
  assert.equal(analyze("Mint a badge, then check in daily!").singleSentence, false);
  assert.equal(analyze("Mint a badge, then check in daily.").singleSentence, true);
});

test("a list is not one idea", () => {
  assert.equal(analyze("Mint badges; add streaks.").singleIdea, false);
  assert.equal(analyze("Mint badges and also add streaks.").singleIdea, false);
});

test("concrete terms must stand alone as words", () => {
  const features = analyze("Make every Monday a badge day.");
  assert.deepEqual(features.concreteTerms, ["day"]);
});