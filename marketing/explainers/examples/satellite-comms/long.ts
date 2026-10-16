/* The long cut: 16:9 for YouTube, about 5 minutes (target 4:40-5:20): eight chapters with chapter cards and YouTube
 * chapter markers, several beats per idea, a recap, the end card. The kit times every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9', target: [292, 320],
  chapters: [
    { title: 'Up and back down', beats: ['loop', 'why'] },
    { title: 'The orbit', beats: ['orbit', 'ring'] },
    { title: 'The uplink', beats: ['uplink', 'spread'] },
    { title: 'Inside the satellite', beats: ['catch', 'shift', 'power'] },
    { title: 'The footprint', beats: ['footprint', 'edge'] },
    { title: 'The rooftop dish', beats: ['aim', 'focus'] },
    { title: 'The delay', beats: ['delay'] },
    { title: 'Recap', beats: ['r-up', 'r-orbit', 'r-chain', 'r-down', 'r-dish', 'r-delay'] },
  ],
};
export default long;
