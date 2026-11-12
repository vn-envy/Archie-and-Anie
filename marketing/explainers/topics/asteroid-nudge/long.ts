/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Chapters: two
 * asteroids (the hook, the pair, the rubble), the crash (the probe, the plume, the recoil), a shorter orbit (the tighter
 * orbit, the light dips), a closer look (the inspector, the mass, the recipe); then a recap. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'Two asteroids', beats: ['hook', 'pair', 'rubble'] },
    { title: 'The crash', beats: ['impact', 'plume', 'recoil'] },
    { title: 'A shorter orbit', beats: ['orbit', 'measure'] },
    { title: 'A closer look', beats: ['arrive', 'weigh', 'recipe'] },
    { title: 'Recap', beats: ['r-plume', 'r-orbit', 'r-inspect'] },
  ],
};
export default long;
