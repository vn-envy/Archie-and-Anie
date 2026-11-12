/* The short cut: 9:16, 2:00-2:50 (2:00-2:20 fits X too). A tighter story of the same world: the hook, the pair, the
 * probe, the plume, the recoil, the tighter orbit, the light dips, and the inspector's recipe. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'Two asteroids', beats: ['hook', 'pair'] },
    { title: 'The crash', beats: ['impact', 'plume', 'recoil'] },
    { title: 'A shorter orbit', beats: ['orbit', 'measure'] },
    { title: 'A closer look', beats: ['recipe'] },
  ],
  xDrop: [],
};
export default short;
