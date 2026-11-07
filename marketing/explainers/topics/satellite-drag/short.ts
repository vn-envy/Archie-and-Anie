/* The short cut: 9:16, 2:00-2:50 (2:00-2:20 fits X too). A tighter story of the same world: the hook, what an orbit
 * is, the drag, why it speeds up as it sinks, the Sun swelling the air, denser air at its height, the runaway and the
 * burn-up. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A telescope comes down', beats: ['hook', 'orbit'] },
    { title: 'Thin air', beats: ['drag', 'faster'] },
    { title: 'The Sun turns it up', beats: ['sun', 'denser'] },
    { title: 'The last weeks', beats: ['runaway', 'reentry'] },
  ],
  xDrop: [],
};
export default short;
