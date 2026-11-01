/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Chapters: clocks
 * fall back (the hook, the clock change), a tilted Earth (the tilt, the orbit), day and night (half lit, the circle of
 * latitude), leaning away (June, December, the equator), why winter is cold (the slant, not distance), the south; then a
 * recap that reopens the orbit, the circle and the clock. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'Clocks fall back', beats: ['hook', 'clocks'] },
    { title: 'A tilted Earth', beats: ['tilt', 'orbit'] },
    { title: 'Day and night', beats: ['half', 'circle'] },
    { title: 'Leaning away', beats: ['june', 'december', 'equator'] },
    { title: 'Why winter is cold', beats: ['slant', 'distance', 'south'] },
    { title: 'Recap', beats: ['r-tilt', 'r-day', 'r-clock'] },
  ],
};
export default long;
