/* The short cut: 9:16, 2:00-2:50 (2:00-2:20 fits X too). A tighter story of the same world: the hook, the ring and
 * its cold air, the waves breaking against it, the sudden warming, the split and the cold air below. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A ring of wind', beats: ['hook', 'night', 'cold'] },
    { title: 'Waves from below', beats: ['waves', 'break'] },
    { title: 'A sudden warming', beats: ['sink', 'warm'] },
    { title: 'The split', beats: ['split', 'spill'] },
  ],
  xDrop: [],
};
export default short;
