/**
 * The official gate, mirrored locally.
 *
 * Source: the competition's RULES.txt ("The gate") and its kit's
 * competition.yaml (`harness.gate: valid`):
 *
 *   "A sealed scorer checks that /output/entry.txt is UTF-8 text of 1 to 240
 *    characters, not only white space, and gives the entry a Valid column of
 *    1 or 0. Only a valid entry goes before the judge."
 *
 * This module reproduces that rule so the program refuses to emit an entry it
 * knows the server would drop. It is a local mirror, not the sealed scorer:
 * character counting here is by Unicode code point, which is the reading that
 * cannot make the text longer than the server sees it.
 */

export const GATE_MIN_CHARS = 1;
export const GATE_MAX_CHARS = 240;

export type GateResult = {
  ok: boolean;
  chars: number;
  bytes: number;
  reasons: string[];
};

/** Count characters by Unicode code point, so a single emoji counts once. */
export function countChars(text: string): number {
  return Array.from(text).length;
}

/** Count bytes as the server stores them: UTF-8. */
export function countBytes(text: string): number {
  return Buffer.byteLength(text, "utf8");
}

/**
 * A lone surrogate cannot be written as valid UTF-8; reject it rather than let
 * the encoder replace it silently and change the bytes the judge reads.
 */
function hasLoneSurrogate(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      i++;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
}

/** Apply the gate to the exact bytes that would be written to /output/entry.txt. */
export function checkGate(text: string): GateResult {
  const chars = countChars(text);
  const bytes = countBytes(text);
  const reasons: string[] = [];

  if (hasLoneSurrogate(text)) {
    reasons.push("text holds a lone surrogate and is not valid UTF-8");
  }
  if (text.trim().length === 0) {
    reasons.push("text is empty or only white space");
  }
  if (chars < GATE_MIN_CHARS) {
    reasons.push(`text is ${chars} characters, under the ${GATE_MIN_CHARS} minimum`);
  }
  if (chars > GATE_MAX_CHARS) {
    reasons.push(`text is ${chars} characters, over the ${GATE_MAX_CHARS} maximum`);
  }

  return { ok: reasons.length === 0, chars, bytes, reasons };
}