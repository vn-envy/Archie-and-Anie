/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Chapters: a super
 * typhoon (the hook), the fuel (a warm sea, evaporation), the engine (condensing heat, a warm core and falling pressure),
 * the spin (the inflow, Earth's rotation), the eye (the eyewall, the eye, the outflow), out of fuel (cooler water or
 * land); then a recap that reopens the fuel, the engine and the spin. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A super typhoon', beats: ['hook'] },
    { title: 'The fuel', beats: ['warm', 'evap'] },
    { title: 'The engine', beats: ['rise', 'core'] },
    { title: 'The spin', beats: ['inflow', 'spin'] },
    { title: 'The eye', beats: ['eyewall', 'eye', 'outflow'] },
    { title: 'Out of fuel', beats: ['fade'] },
    { title: 'Recap', beats: ['r-fuel', 'r-engine', 'r-spin'] },
  ],
};
export default long;
