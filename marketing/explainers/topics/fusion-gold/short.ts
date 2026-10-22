/* The short cut: 9:16, ONE cut for Shorts, Reels, TikTok and X (founder's one-off: fast, about 1:45-2:10, never over
 * X's 2:20, so no X trim is needed). The pace is the kit's 'short' profile; it feels fast from short captions, quick
 * moves and a new picture every beat: the machine and its gold, the reaction, the knock-out and the decay, why fusion's
 * neutrons, the pricier metal, what a neutron is worth, and the plan. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'Mercury to gold', beats: ['hook', 'fuse', 'knock', 'gold'] },
    { title: 'Why fusion', beats: ['fast'] },
    { title: 'Aim at radium', beats: ['radium', 'actinium'] },
    { title: "A neutron's worth", beats: ['value', 'gain'] },
    { title: 'The plan', beats: ['plan'] },
  ],
  xDrop: [],
};
export default short;
