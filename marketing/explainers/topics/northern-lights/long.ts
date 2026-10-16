/* The long cut: 16:9 for YouTube, about 5 minutes (4:40-5:20), the SLOWER cut (pace profile 'long': 10 characters a
 * second, longer holds and breaths, slow camera moves). Six chapters with chapter cards and YouTube chapter markers:
 * the sky, the Sun, Earth's shield, the oval, why the air glows (green, red, the nitrogen fringe), and a recap that
 * reopens each part. The kit times every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'Light in the sky', beats: ['sky'] },
    { title: 'A storm on the Sun', beats: ['cme', 'cross'] },
    { title: 'Earth\'s shield', beats: ['shield', 'link', 'tail'] },
    { title: 'The auroral oval', beats: ['oval', 'storm'] },
    { title: 'Why the air glows', beats: ['atom', 'red', 'nitro'] },
    { title: 'Recap', beats: ['r-sun', 'r-field', 'r-glow'] },
  ],
};
export default long;
