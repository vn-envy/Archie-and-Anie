/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, target 2:00-2:20 (brief section 5): a selection of
 * the long cut's beats with their tighter captions (copy.ts `short`), no chapter cards and no new claims. The hook is
 * on screen from 0.25 s (the title card; see kit_dependencies for the brief's exact hook line). The notice is the
 * last story beat, then the hold and "Archie & Anie. Coming soon." xDrop: 'small' first, then 'hop' if the X trim
 * is still over 2:20. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true, target: [120, 140], eyebrow: "HERE'S THE PHYSICS",
  chapters: [
    { title: 'Upside down', beats: ['demo', 'hop'] },
    { title: 'Grip', beats: ['wings', 'fans', 'small', 'twog'] },
    { title: 'Hop', beats: ['coldgas', 'seconds'] },
    { title: 'Honest', beats: [{ id: 'unknowns', items: ['chip', 'nm', 'np', 'nf'] }, 'notice'] },
  ],
  xDrop: ['small'],
};
export default short;
