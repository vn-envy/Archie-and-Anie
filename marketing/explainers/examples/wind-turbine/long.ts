/* The long cut: 16:9 for YouTube, about 5 minutes (target 4:40-5:20). Slower and deeper: seven chapters (each with a
 * chapter card and a YouTube chapter marker), several beats per idea, a recap, the end card. The kit times every beat
 * from its words (pacing.ts); this file only chooses and orders them. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9', target: [280, 320],
  chapters: [
    { title: 'Wind in, electricity out', beats: ['site', 'scale'] },
    { title: 'The wind', beats: ['air', 'cube', 'betz'] },
    { title: 'The blades', beats: ['lift', 'tip'] },
    { title: 'Inside the nacelle', beats: ['shaft', 'gearbox', 'gen'] },
    { title: 'To the grid', beats: ['trafo', 'tower'] },
    { title: 'Wind speed and storms', beats: ['window', 'pitch'] },
    { title: 'Recap', beats: ['r-wind', 'r-lift', 'r-gear', 'r-gen', 'r-grid', 'r-year'] },
  ],
};
export default long;
