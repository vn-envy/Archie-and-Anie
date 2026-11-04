/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Chapters: a
 * light-day away (the hook, the delay), its own heat (too far for sunlight, the fuel, decay heat), heat to current (the
 * thermocouples, the Seebeck effect, the fins, hundreds wired together), running down (the decline, switching off);
 * then a recap that reopens the heat, the thermocouples and the decline. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A light-day away', beats: ['hook', 'delay'] },
    { title: 'Its own heat', beats: ['far', 'fuel', 'decay'] },
    { title: 'Heat to current', beats: ['junction', 'seebeck', 'fins', 'many'] },
    { title: 'Running down', beats: ['decline', 'shutdown'] },
    { title: 'Recap', beats: ['r-heat', 'r-couple', 'r-decline'] },
  ],
};
export default long;
