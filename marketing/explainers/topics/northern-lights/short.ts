/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2-3 minutes (2:00-2:50). The same world and beats
 * as the long cut with their tighter captions (def.short), the short pace profile and no chapter cards: the hook (the
 * headline over the glowing curtain from 0.25 s), then the Sun, the shield, the oval and the glow. Over X's 2:20 the
 * X trim drops the xDrop beats. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'Light in the sky', beats: ['sky'] },
    { title: 'From the Sun', beats: [{ id: 'cme', items: ['nts', 'cmel'] }, { id: 'cross', items: ['nts', 'spd'] }] },
    // the tail without SNAPS BACK: the caption says it, and the snap plays after MAGNETOTAIL has been read
    { title: 'Earth\'s shield', beats: ['shield', 'link', { id: 'tail', items: ['tail'] }] },
    { title: 'The oval', beats: [{ id: 'oval', items: ['ring'] }, 'storm'] },
    { title: 'The glow', beats: ['atom', 'red'] },
  ],
  // the closing hold stays on the red beat's picture (no glide back): the end card comes sooner
  holdId: 'hold-short',
  xDrop: ['cross'],
};
export default short;
