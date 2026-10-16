/* Pacing is enforced by the kit, not left to taste (the founder's rule: the pace must be understandable).
 *
 *   - Every text item (caption, label, chip, payload, chapter card, title) stays on screen at least
 *     readTime(text) = max(2.5 s + 0.3 s per word, characters / 12): never more than 12 characters a second.
 *   - No two text items appear within 0.6 s of each other (the scheduler keeps 0.7 s so frame rounding never bites).
 *   - The camera settles (velocity near zero) before any text appears; captions wait for the move to end.
 *   - A beat cannot start before the previous caption's hold (and its hand-off) has finished.
 *   - After a reveal (a bubble opening, a cut, an explode) there is a breathing hold before the caption.
 *   - Motion eases in and out (inOut cubic for moves, the house bezier for reveals).
 * timeline.ts computes every beat's times from these numbers; qa.mjs checks the rendered frames against them. */
export const PACE = {
  minHold: 2.5,
  perWord: 0.3,
  maxCps: 12,
  /** QA: minimum seconds between two text appearances */
  textGap: 0.6,
  /** scheduler: the gap it actually keeps (margin over textGap) */
  schedGap: 0.7,
  /** seconds the camera must have been at rest before text appears */
  settle: 0.35,
  /** px/s at the frame edge below which the camera counts as settled */
  speedEps: 4,
  /** caption leader + plate draw-on before its words appear */
  capDraw: 0.9,
  /** caption undraw */
  capLeave: 0.5,
  /** breathing hold after a reveal, before the caption */
  breath: 0.6,
  /** breathing hold after a caption leaves, before the next camera move (when there is no hand-off) */
  breathAfter: 0.5,
  /** item fade in / out */
  fade: 0.35,
  /** QA: longest stretch with nothing changing on screen outside deliberate holds */
  freeze: 6,
};
export const wordsOf = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
export const charsOf = (s: string) => [...s.replace(/\s+/g, ' ').trim()].length;
/** minimum on-screen seconds for a text: max(2.5 + 0.3/word, chars/12) */
export function readTime(text: string) {
  if (!text || !text.trim()) return 0;
  return Math.max(PACE.minHold + PACE.perWord * wordsOf(text), charsOf(text) / PACE.maxCps);
}
/** the caption types in quickly (a reader at 12 chars/s never catches the caret): done in <= 1.4 s */
export function typeRate(text: string) { return Math.max(60, charsOf(text) / 1.4); }
export const typeDur = (text: string) => charsOf(text) / typeRate(text);
