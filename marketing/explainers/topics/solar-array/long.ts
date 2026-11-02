/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Chapters: new wings
 * (the hook, the power), why new ones (the old wings, mounted in front), rolled up (the drum, the boom, the stored
 * energy), unrolling itself (the release, no motor, the tension), sunlight to power (the cells); then a recap that
 * reopens the boom, the unrolling and the power. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'New wings', beats: ['hook', 'power'] },
    { title: 'Why new ones', beats: ['old', 'front'] },
    { title: 'Rolled up', beats: ['stowed', 'boom', 'energy'] },
    { title: 'Unrolling itself', beats: ['release', 'nomotor', 'tension'] },
    { title: 'Sunlight to power', beats: ['cells'] },
    { title: 'Recap', beats: ['r-roll', 'r-unroll', 'r-power'] },
  ],
};
export default long;
