/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, target 2:00-2:20 (brief section 5): a selection of
 * the long cut's beats with their tighter captions (copy.ts `short`), no chapter cards and no new claims. The hook is
 * on screen from 0.25 s (the title card; see script.md for the brief's exact hook line). The notice is the last story
 * beat, then the hold and "Archie & Anie. Coming soon." Labels a short caption already says are left out (items
 * lists), so the short stays tighter than the long cut. xDrop: 'small' first, then 'hop' if the X trim is still
 * over 2:20. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true, target: [120, 140], eyebrow: "HERE'S THE PHYSICS",
  chapters: [
    { title: 'Upside down', beats: [{ id: 'demo', items: ['nts', 'chip'] }, { id: 'hop', items: ['chip'] }] },
    { title: 'Grip', beats: [{ id: 'wings', items: ['v100', 'slow', 'v200'] }, 'fans', { id: 'small', items: ['sec', 'chip', 'less', 'area'] }, 'twog'] },
    { title: 'Hop', beats: ['coldgas', { id: 'seconds', items: ['chip', 'gas'] }] },
    { title: 'Honest', beats: [{ id: 'unknowns', items: ['chip', 'nm', 'np', 'nf'] }, 'notice'] },
  ],
  xDrop: ['small'],
};
export default short;
