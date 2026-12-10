/**
 * Reading a sentence the way the judge's brief does.
 *
 * Every feature below is a mechanical reading of the text — no model call, no
 * random draw, no clock — so two runs of the program always see the same
 * sentence the same way. The features map onto the judge's five criteria in
 * `score.ts`; RULES.txt ("The judge") is the source for each one.
 */

import { countChars, countBytes } from "./gate.ts";

/** Words the brief calls hype ("no jargon and no hype"). Matched case-insensitively. */
export const HYPE_TERMS: string[] = [
  "unlock",
  "10x",
  "revolutionar",
  "game-chang",
  "seamless",
  "viral",
  "disrupt",
  "cutting-edge",
  "best-in-class",
  "world-class",
  "supercharge",
  "skyrocket",
  "mind-blowing",
  "insane",
];

/** Coinages and growth-team jargon a reader would have to look up. */
export const INVENTED_TERMS: string[] = [
  "shard",
  "engagement",
  "retention",
  "funnel",
  "kpi",
  "growth hack",
  "leverage",
  "conversion rate",
  "arpu",
  "ltv",
  "churn",
  "synergy",
];

/** Verbs that name a step someone could build or run soon. */
export const BUILDABLE_VERBS: string[] = [
  "make",
  "have",
  "give",
  "add",
  "turn",
  "let",
  "show",
  "require",
  "mint",
  "open",
];

/** Nouns that make the step concrete: a thing on the screen or in the flow. */
export const CONCRETE_TERMS: string[] = [
  "seven-day",
  "seven",
  "week",
  "day",
  "streak",
  "counter",
  "window",
  "profile",
  "timer",
];

export type Features = {
  mentionsBadge: boolean;
  mentionsCheckIn: boolean;
  mentionsMint: boolean;
  buildableVerb: string | null;
  concreteTerms: string[];
  hasCause: boolean;
  cause: string;
  causeNamesOutcome: boolean;
  singleSentence: boolean;
  singleIdea: boolean;
  wordCount: number;
  chars: number;
  bytes: number;
  hypeTerms: string[];
  inventedTerms: string[];
};

const BADGE = /\bbadges?\b/;
const CHECK_IN = /\bcheck[- ]?ins?\b/;
const MINT = /\bmints?\b|\bminted\b|\bminting\b/;

/** The part of the sentence after the causal connector, or "" when it has none. */
export function causeClause(lower: string): string {
  const at = lower.indexOf(" so ");
  if (at < 0) return "";
  return lower.slice(at + 4).replace(/[.!?]+$/, "").trim();
}

function words(text: string): string[] {
  const trimmed = text.trim();
  return trimmed.length === 0 ? [] : trimmed.split(/\s+/);
}

function happensAtEndOnly(text: string): boolean {
  const terminators = text.match(/[.!?]/g) ?? [];
  if (terminators.length !== 1) return false;
  return text.trimEnd().endsWith(".");
}

export function analyze(text: string): Features {
  const lower = text.toLowerCase();
  const firstWord = (words(lower)[0] ?? "").replace(/[^a-z-]/g, "");
  const cause = causeClause(lower);

  const hypeTerms = HYPE_TERMS.filter((term) => lower.includes(term));
  const inventedTerms = INVENTED_TERMS.filter((term) => lower.includes(term));
  const concreteTerms = CONCRETE_TERMS.filter((term) =>
    new RegExp(`(^|[^a-z-])${term}([^a-z-]|$)`).test(lower)
  );

  return {
    mentionsBadge: BADGE.test(lower),
    mentionsCheckIn: CHECK_IN.test(lower),
    mentionsMint: MINT.test(lower),
    buildableVerb: BUILDABLE_VERBS.includes(firstWord) ? firstWord : null,
    concreteTerms,
    hasCause: cause.length > 0 && words(cause).length >= 4,
    cause,
    causeNamesOutcome: MINT.test(cause) || CHECK_IN.test(cause),
    singleSentence: happensAtEndOnly(text),
    singleIdea: !lower.includes(";") && !lower.includes(" and also "),
    wordCount: words(text).length,
    chars: countChars(text),
    bytes: countBytes(text),
    hypeTerms,
    inventedTerms,
  };
}