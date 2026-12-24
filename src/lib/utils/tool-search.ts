import { toolsContent } from "@/content/tools.content";
import type { Tool } from "@/config/tools";

const FA_TO_EN_KEYS: Record<string, string> = {
  ض: "q", ص: "w", ث: "e", ق: "r", ف: "t", غ: "y", ع: "u", ه: "i", خ: "o", ح: "p",
  ج: "[", چ: "]", ش: "a", س: "s", ی: "d", ب: "f", ل: "g", ا: "h", ت: "j", ن: "k",
  م: "l", ک: ";", گ: "'", ظ: "z", ط: "x", ز: "c", ر: "v", ذ: "b", د: "n", پ: "m",
  و: ",",
};

const EN_TO_FA_KEYS: Record<string, string> = Object.fromEntries(
  Object.entries(FA_TO_EN_KEYS).map(([fa, en]) => [en, fa]),
);

/** Normalize Persian/Arabic characters, digits, ZWNJ, and punctuation for matching. */
export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[يئ]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[\u064B-\u065F\u0670\u200C\u200D]/g, " ")
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Convert text typed on the wrong keyboard layout (FA <-> EN QWERTY). */
export function flipKeyboardLayout(input: string): string {
  const lower = input.toLowerCase();
  const hasPersian = /[\u0600-\u06FF]/.test(lower);
  const map = hasPersian ? FA_TO_EN_KEYS : EN_TO_FA_KEYS;
  let out = "";
  for (const ch of lower) {
    out += map[ch] ?? ch;
  }
  return normalizeSearchText(out);
}

/** Bounded Damerau-Levenshtein distance (handles typos & adjacent swaps like foramt -> format). */
export function damerauDistance(a: string, b: string, maxDist: number): number {
  const lenA = a.length;
  const lenB = b.length;
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1;
  if (a === b) return 0;
  if (lenA === 0) return lenB;
  if (lenB === 0) return lenA;

  const dp: number[][] = Array.from({ length: lenA + 1 }, () =>
    new Array<number>(lenB + 1).fill(0),
  );
  for (let i = 0; i <= lenA; i++) dp[i][0] = i;
  for (let j = 0; j <= lenB; j++) dp[0][j] = j;

  for (let i = 1; i <= lenA; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[lenA][lenB];
}

export interface SearchableToolEntry {
  id: string;
  titleText: string;
  titleWords: string[];
  metaText: string;
  metaWords: string[];
  descText: string;
  descWords: string[];
}

export function buildToolSearchIndex(tools: readonly Tool[]): SearchableToolEntry[] {
  const faItems = toolsContent.fa.items as Record<string, { title: string; description: string }>;
  const enItems = toolsContent.en.items as Record<string, { title: string; description: string }>;
  const faCats = toolsContent.fa.categories as Record<string, string>;
  const enCats = toolsContent.en.categories as Record<string, string>;

  return tools.map((tool) => {
    const titleText = normalizeSearchText(
      `${enItems[tool.id]?.title ?? ""} ${faItems[tool.id]?.title ?? ""}`,
    );
    const metaText = normalizeSearchText(
      `${tool.id} ${tool.category} ${enCats[tool.category] ?? ""} ${faCats[tool.category] ?? ""}`,
    );
    const descText = normalizeSearchText(
      `${enItems[tool.id]?.description ?? ""} ${faItems[tool.id]?.description ?? ""}`,
    );

    return {
      id: tool.id,
      titleText,
      titleWords: titleText ? titleText.split(" ") : [],
      metaText,
      metaWords: metaText ? metaText.split(" ") : [],
      descText,
      descWords: descText ? descText.split(" ") : [],
    };
  });
}

function scoreTerm(term: string, entry: SearchableToolEntry): number {
  if (!term) return 0;

  // 1. Direct substring / word matches (highest priority)
  for (const w of entry.titleWords) {
    if (w === term) return 100;
    if (w.startsWith(term)) return 85;
  }
  if (entry.titleText.includes(term)) return 72;

  for (const w of entry.metaWords) {
    if (w === term) return 68;
    if (w.startsWith(term)) return 58;
  }
  if (entry.metaText.includes(term)) return 50;

  if (entry.descText.includes(term)) return 36;

  // 2. Typo-tolerant fuzzy match (1 edit for >=3 chars, 2 edits for >=6 chars)
  if (term.length < 3) return 0;
  const maxDist = term.length >= 6 ? 2 : 1;

  let best = 0;
  const checkWords = (words: string[], baseScore: number) => {
    for (const w of words) {
      if (w.length < 3) continue;
      // Also check prefix of longer words (e.g. "respin" vs "response")
      const candidate = w.length > term.length + maxDist ? w.slice(0, term.length) : w;
      const dist = damerauDistance(term, candidate, maxDist);
      if (dist <= maxDist) {
        const s = baseScore - dist * 12;
        if (s > best) best = s;
      }
    }
  };

  checkWords(entry.titleWords, 62);
  if (best < 48) checkWords(entry.metaWords, 46);
  if (best < 28) checkWords(entry.descWords, 26);

  return best;
}

function scoreQuery(terms: string[], entry: SearchableToolEntry): number {
  if (terms.length === 0) return 0;
  let total = 0;
  for (const term of terms) {
    const s = scoreTerm(term, entry);
    if (s <= 0) return 0;
    total += s;
  }
  return total;
}

/**
 * Search tools across both Persian & English with typo tolerance and keyboard-layout recovery.
 * Returns matched tool IDs sorted by relevance (highest first).
 */
export function searchToolIds(index: readonly SearchableToolEntry[], rawQuery: string): string[] {
  const normalized = normalizeSearchText(rawQuery);
  if (!normalized) return index.map((e) => e.id);

  const primaryTerms = normalized.split(" ").filter(Boolean);
  const flipped = flipKeyboardLayout(rawQuery);
  const flippedTerms =
    flipped && flipped !== normalized ? flipped.split(" ").filter(Boolean) : [];

  const scored: { id: string; score: number }[] = [];

  for (const entry of index) {
    let score = scoreQuery(primaryTerms, entry);
    if (score === 0 && flippedTerms.length > 0) {
      const altScore = scoreQuery(flippedTerms, entry);
      if (altScore > 0) score = altScore * 0.85;
    }
    if (score > 0) {
      scored.push({ id: entry.id, score });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.id);
}
