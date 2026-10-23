/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Six chapters: the
 * hour that falls back by itself, the atomic second, one world time, asking the time (the question, the reply, the
 * round trip), between checks (the quartz and its drift), the hour (the UTC count, the offset, the rulebook, the wall
 * clock); then a recap that reopens the lab, the chain and the phone. The kit times every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'Back an hour', beats: ['hook'] },
    { title: 'Counting waves', beats: ['atom', 'count'] },
    { title: 'One world time', beats: ['ensemble', 'server'] },
    { title: 'Asking the time', beats: ['ask', 'delay'] },
    { title: 'Between checks', beats: ['quartz', 'drift'] },
    { title: 'The hour', beats: ['utc', 'rule', 'wall'] },
    { title: 'Recap', beats: ['r-atom', 'r-ask', 'r-hour'] },
  ],
};
export default long;
