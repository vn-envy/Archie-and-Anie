/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Six chapters:
 * the fountain that fires and stops, the inside (the reservoir, the conduit, the vent), charging up (the feeder, the
 * bulge and its tiltmeter), the gas engine (dissolved, bubbles, foam), the fountain (the burst, the drain, the stop),
 * the reset and the record; then a recap that reopens the charging, the gas engine and the cycle. The kit times every
 * beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'Fire, then stop', beats: ['site'] },
    { title: 'Inside', beats: ['inside'] },
    { title: 'Charging up', beats: ['recharge', 'tilt'] },
    { title: 'The gas engine', beats: ['fizz', 'bubbles', 'foam'] },
    { title: 'The fountain', beats: ['fountain', 'drain', 'stop'] },
    { title: 'The reset', beats: ['reset', 'record'] },
    { title: 'Recap', beats: ['r-charge', 'r-gas', 'r-cycle'] },
  ],
};
export default long;
