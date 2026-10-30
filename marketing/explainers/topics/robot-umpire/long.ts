/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Five chapters: a
 * robot umpire (the pitch and its flight), many cameras (the ring of cameras, one camera's flat view), where the ball is
 * (triangulation, the tracked path), the strike zone (built from the batter's height, judged on one slice, the call), the
 * challenge (the tap, the replay); then a recap that reopens the cameras, the zone and the call. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A robot umpire', beats: ['hook', 'flight'] },
    { title: 'Many cameras', beats: ['cams', 'sensor'] },
    { title: 'Where the ball is', beats: ['triangulate', 'track'] },
    { title: 'The strike zone', beats: ['zone', 'slice', 'call'] },
    { title: 'The challenge', beats: ['challenge', 'verdict'] },
    { title: 'Recap', beats: ['r-see', 'r-zone', 'r-call'] },
  ],
};
export default long;
