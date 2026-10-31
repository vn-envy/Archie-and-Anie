/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats with the short pace profile and no chapter cards: the record, its growth, water in, sugar from the leaves, the
 * phloem, the pressure that drives it, and what makes a giant (more phloem, one fruit). */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A record pumpkin', beats: ['hook', 'growth'] },
    { title: 'Water in', beats: ['water'] },
    { title: 'Sugar from sunlight', beats: ['leaves', 'phloem'] },
    { title: 'Pressure flow', beats: [{ id: 'load', items: ['nts', 'lf', 'hp'] }] },   // no magnifier tag on a phone: the bigger magnifier leaves it no room
    { title: 'Built to be giant', beats: ['more', 'one'] },
  ],
};
export default short;
