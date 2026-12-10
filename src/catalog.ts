/**
 * The candidate sentences the program chooses between.
 *
 * Every candidate carries one single idea for growing AgentQuest, and each
 * idea is a change to the badge or the check-in loop rather than a different
 * product, because that is what the judge's brief asks for (see RULES.txt,
 * "The judge", criteria 2 and 4).
 *
 * The program never emits a candidate it has not scored: `select` picks the
 * highest-scoring one, and `gate` must pass before anything is written.
 * Editing this file is how a different idea is proposed; the scoring rules in
 * `analyze.ts` and `score.ts` are what decide, and they are shared by all
 * candidates alike.
 */

export type Candidate = {
  /** Stable id, used for tie-breaks and in the report. */
  id: string;
  /** The one growth loop this sentence proposes, in the speaker's own words. */
  idea: string;
  /** The sentence exactly as it would be written to /output/entry.txt. */
  text: string;
};

export const CANDIDATES: Candidate[] = [
  {
    id: "streak-seven",
    idea:
      "A seven-day streak badge only daily check-ins can advance, minting on the seventh straight day, so the badge pays for returning.",
    text:
      "Make the daily check-in the only way to advance a visible seven-day streak badge, so the badge mints on the seventh straight check-in and nobody earns it without returning every day.",
  },
  {
    id: "checkin-shards",
    idea:
      "Each daily check-in mints one of seven badge shards, and the seventh day mints the finished badge.",
    text:
      "Have each daily check-in mint one of seven badge shards and mint the finished badge on the seventh day, so a badge cannot be minted without a week of daily returns.",
  },
  {
    id: "claim-window",
    idea:
      "A badge's claim window opens only on a daily check-in, so holders return to finish the badge they started.",
    text:
      "Give every badge a seven-day claim window that only a daily check-in opens, so holders come back to finish the badge they started.",
  },
  {
    id: "streak-milestones",
    idea:
      "A badge mints every seven unbroken daily check-ins, with the streak counter shown on the profile.",
    text:
      "Mint a badge for every seven unbroken daily check-ins and show the streak counter on the profile, so a longer streak is worth more badges.",
  },
];