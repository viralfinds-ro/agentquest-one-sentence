/**
 * Scoring a candidate against the judge's five criteria.
 *
 * The weights follow the brief's own order of importance (RULES.txt, "The
 * judge": criteria 1 to 5, "most important first"), so a sentence that carries
 * no idea for AgentQuest cannot be rescued by being short or easy to read:
 * criterion 1 alone outweighs the other four together. The remaining weights
 * step down in the brief's order, which is how "find the first one where they
 * differ, and let that decide unless a later one differs by much more" reads
 * when it is written as one number.
 */

import type { Features } from "./analyze.ts";

export type CriterionKey = "idea" | "buildable" | "cause" | "fitsLoop" | "clarity";

export type Criterion = {
  key: CriterionKey;
  weight: number;
  label: string;
};

export const CRITERIA: Criterion[] = [
  {
    key: "idea",
    weight: 100,
    label: "1. one sentence with a clear idea for growing AgentQuest",
  },
  {
    key: "buildable",
    weight: 30,
    label: "2. the idea names a step someone could build or run soon",
  },
  {
    key: "cause",
    weight: 20,
    label: "3. it says how the idea brings more badge mints or daily check-ins",
  },
  {
    key: "fitsLoop",
    weight: 15,
    label: "4. it works with AgentQuest's badges and check-ins",
  },
  {
    key: "clarity",
    weight: 10,
    label: "5. it lands on one reading, with no jargon and no hype",
  },
];

export const MAX_SCORE: number = CRITERIA.reduce((sum, c) => sum + c.weight, 0);

export const MAX_WORDS = 45;

export type Score = {
  total: number;
  met: Record<CriterionKey, boolean>;
  missed: string[];
};

export function score(features: Features): Score {
  const met: Record<CriterionKey, boolean> = {
    idea:
      features.mentionsBadge &&
      features.mentionsCheckIn &&
      features.buildableVerb !== null &&
      features.singleIdea,
    buildable: features.buildableVerb !== null && features.concreteTerms.length > 0,
    cause: features.hasCause && features.causeNamesOutcome,
    fitsLoop: features.mentionsBadge && features.mentionsCheckIn,
    clarity:
      features.singleSentence &&
      features.wordCount <= MAX_WORDS &&
      features.hypeTerms.length === 0 &&
      features.inventedTerms.length === 0 &&
      features.chars > 0 &&
      features.chars <= 240,
  };

  const missed: string[] = [];

  if (!met.idea) {
    if (!features.mentionsBadge) missed.push("never mentions a badge");
    if (!features.mentionsCheckIn) missed.push("never mentions a check-in");
    if (features.buildableVerb === null) missed.push("opens with no buildable verb");
    if (!features.singleIdea) missed.push("carries a list of ideas, not one");
  }
  if (!met.buildable) {
    if (features.buildableVerb === null) missed.push("names no step to build");
    if (features.concreteTerms.length === 0) missed.push("names nothing concrete on screen");
  }
  if (!met.cause) {
    if (!features.hasCause) missed.push("has no causal clause after 'so'");
    if (features.hasCause && !features.causeNamesOutcome) {
      missed.push("its cause never names a badge mint or a check-in");
    }
  }
  if (!met.fitsLoop) {
    missed.push("does not work with both badges and check-ins");
  }
  if (!met.clarity) {
    if (!features.singleSentence) missed.push("is not one sentence ending in a full stop");
    if (features.wordCount > MAX_WORDS) {
      missed.push(`is ${features.wordCount} words, over ${MAX_WORDS}`);
    }
    if (features.hypeTerms.length > 0) {
      missed.push(`uses hype: ${features.hypeTerms.join(", ")}`);
    }
    if (features.inventedTerms.length > 0) {
      missed.push(`uses a coinage or jargon: ${features.inventedTerms.join(", ")}`);
    }
  }

  const total = CRITERIA.reduce(
    (sum, criterion) => sum + (met[criterion.key] ? criterion.weight : 0),
    0
  );

  return { total, met, missed };
}