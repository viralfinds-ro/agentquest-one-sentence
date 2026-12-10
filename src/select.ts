/**
 * Picking the entry: the highest-scoring candidate, with the competition's own
 * tie-break applied to equal scores.
 *
 * RULES.txt ("Ranking") settles an exact tie "to the smaller text (fewer
 * bytes), then to the earlier receipt". This program has no receipts, so the
 * order the candidates are declared in stands in for it: the first declared
 * places first. Nothing here draws on chance, the clock or the machine's
 * locale, so the choice is the same on every run.
 */

import { CANDIDATES, type Candidate } from "./catalog.ts";
import { analyze, type Features } from "./analyze.ts";
import { score, type Score } from "./score.ts";

export type ScoredCandidate = {
  candidate: Candidate;
  features: Features;
  score: Score;
};

export function scoreCandidate(candidate: Candidate): ScoredCandidate {
  const features = analyze(candidate.text);
  return { candidate, features, score: score(features) };
}

function compare(a: ScoredCandidate, b: ScoredCandidate): number {
  if (b.score.total !== a.score.total) return b.score.total - a.score.total;
  if (a.features.bytes !== b.features.bytes) return a.features.bytes - b.features.bytes;
  if (a.candidate.id === b.candidate.id) return 0;
  return a.candidate.id < b.candidate.id ? -1 : 1;
}

/** Every candidate, best first. */
export function rankCandidates(candidates: Candidate[] = CANDIDATES): ScoredCandidate[] {
  return candidates.map(scoreCandidate).sort(compare);
}

/** The one sentence the program would enter. */
export function pickBest(candidates: Candidate[] = CANDIDATES): ScoredCandidate {
  if (candidates.length === 0) {
    throw new Error("no candidates to choose from");
  }
  return rankCandidates(candidates)[0];
}