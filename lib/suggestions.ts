export type Suggestion = { text: string; fromHistory: boolean };

const LIMIT = 10;
const MAX_LENGTH = 60;

/** Parts of a title that describe the upload, not the song. */
const NOISE =
  /\b(official|music video|video|m\/?v|audio|lyrics?|visualizer|trailer|teaser|concert|prod|playlist|episode|ep|full|hot tiktok)\b|\p{Extended_Pictographic}|#/iu;

/** What people often add to a song or an artist. Used when few real phrases match. */
const ENDINGS = ["remix", "lofi", "karaoke", "live", "acoustic"];

/**
 * Lower case without accents, so "son tung" finds "Sơn Tùng". Only Latin accents
 * go: in Hindi and similar scripts the marks are vowels. Keeps the length of the
 * text, which the highlighting relies on.
 */
export const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replaceAll("đ", "d");

const tidy = (text: string) => text.normalize("NFC").replace(/\s+/g, " ").trim();

/** "Tìm Em - Quốc Thiên ft. X | Live Concert" -> ["tìm em", "quốc thiên ft. x"] */
export function phrasesFromTitle(title: string): string[] {
  return title
    .replace(/[([{【].*?[)\]}】]/g, " ")
    .split(/[|♫•:"“”]|\s[-–—/]+\s|\s-|-\s/)
    .map((part) => tidy(part.replace(/[^\p{L}\p{N}\p{M})]+$/u, "")).toLowerCase())
    .filter((part) => part.length >= 3 && part.length <= MAX_LENGTH && !NOISE.test(part));
}

export const artistFromChannel = (name: string) =>
  tidy(name.replace(/\b(official|topic|vevo)\b|VEVO$/gi, "").replace(/\s-\s*$/, "")).toLowerCase();

/** 0: starts with the input; 1: every typed word starts a word in it; null: no match. */
function rank(candidate: string, needle: string): 0 | 1 | null {
  if (candidate.startsWith(needle)) return 0;
  const words = candidate.split(/[^\p{L}\p{N}\p{M}]+/u);
  return needle.split(" ").every((part) => words.some((word) => word.startsWith(part))) ? 1 : null;
}

/** The user's own searches first, then phrases, best matches first. */
export function suggest(input: string, history: string[], phrases: string[], limit = LIMIT): Suggestion[] {
  const typed = tidy(input);
  const needle = fold(typed);
  const seen = new Set([needle]);
  const result: Suggestion[] = [];

  const add = (texts: string[], fromHistory: boolean, max: number) => {
    for (const text of texts) {
      if (result.length >= max) return;
      const key = fold(text);
      if (seen.has(key)) continue;
      seen.add(key);
      result.push({ text, fromHistory });
    }
  };
  const matching = (texts: string[]) => {
    const ranked = texts.map((text) => ({ text, rank: rank(fold(text), needle) }));
    return [0, 1].flatMap((wanted) =>
      ranked.filter((entry) => entry.rank === wanted).map(({ text }) => text),
    );
  };

  // Leave room for new ideas next to a long history.
  add(matching(history), true, Math.ceil(limit / 2));
  add(matching(phrases), false, limit);
  if (needle) {
    add(ENDINGS.filter((ending) => !needle.includes(ending)).map((ending) => `${typed} ${ending}`), false, limit);
  }
  return result;
}
