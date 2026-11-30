/* The short cut: 9:16, the same world, a tighter story (the hook, the numbering, the loupe and the bin, the one repair,
 * the dashed road, the limit and the fallback). No claim that is not in the long cut. It keeps the labels it had before
 * the review pass: the journal card and the per-pin slips the long cut gained need their own 9:16 layout (there is no
 * room under a phone's caption band for the card, the slips and the tags at once). */
import type { CutSpec } from 'isometric-explainers/kit';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true, push: 0,
  chapters: [
    { title: 'The question', beats: ['hook'] },
    { title: 'Every part cites a line', beats: [{ id: 'stamped', items: ['fa', 'af'] }, { id: 'towns', items: ['fa', 'sc', 'sl', 'al'] }, { id: 'back', items: ['fa', 'sc', 'er'] }, { id: 'dashed', items: ['fa', 'sc', 'inf'] }] },
    { title: 'What it proves', beats: [{ id: 'limit', items: ['fa', 'sc', 'wi', 'ck'] }] },
    { title: 'When it fails', beats: ['across'] },
  ],
  xDrop: [],
};
export default short;
