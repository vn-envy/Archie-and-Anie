/* The short cut: 9:16, 2:00-2:50 (2:00-2:20 fits X too). A tighter story of the same world: the hook, the rings, the
 * notch and the tooth, a wrong ring, the code, open, then the CT scan that read the code. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A lock from the sea', beats: ['hook', 'parts'] },
    { title: 'Inside the rings', beats: ['notch', 'locked', 'code', 'open'] },
    { title: 'Seeing inside', beats: ['ct', 'slices', 'read'] },
  ],
  xDrop: [],
};
export default short;
