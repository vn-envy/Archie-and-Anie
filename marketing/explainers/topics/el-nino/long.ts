/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Six chapters:
 * the widest ocean, the warm pool (the pile-up, the thermocline, the loop), the slip (the trigger, the Kelvin wave,
 * the arrival), the feedback, reading it (the satellite and the buoys, the planet), the reset and the scale card, and a
 * recap that reopens the pool, the wave and the feedback. The kit times every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'The widest ocean', beats: ['site'] },
    { title: 'The warm pool', beats: ['pile', { id: 'thermocline', items: ['thermo', 'dw', 'upw'] }, 'loop'] },
    { title: 'The slip', beats: ['slacken', 'wave', 'arrive'] },
    { title: 'It feeds itself', beats: [{ id: 'feedback', items: ['tl', 'fb', 'rain'] }] },
    { title: 'Reading it', beats: ['measure', 'planet'] },
    { title: 'The reset', beats: ['reset', 'scale'] },
    { title: 'Recap', beats: ['r-pool', 'r-wave', 'r-feedback'] },
  ],
};
export default long;
