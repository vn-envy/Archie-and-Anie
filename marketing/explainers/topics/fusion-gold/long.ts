/* The long cut: 16:9. This topic is a founder-requested one-off for X: only the short cut is made (make.mjs --only
 * short), so the long cut lists the same beats in the same chapters, only so the topic builds. It is never rendered. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'Mercury to gold', beats: ['hook', 'fuse', 'knock', 'gold'] },
    { title: 'Why fusion', beats: ['fast'] },
    { title: 'Aim at radium', beats: ['radium', 'actinium'] },
    { title: "A neutron's worth", beats: ['value', 'gain'] },
    { title: 'The plan', beats: ['plan'] },
  ],
};
export default long;
