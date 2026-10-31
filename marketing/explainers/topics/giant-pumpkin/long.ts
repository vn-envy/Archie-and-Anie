/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Five chapters: a
 * record pumpkin (the record, its peak growth), water in (the roots and the xylem), sugar from sunlight (the leaves, the
 * phloem), pressure flow (loading in the leaf, unloading at the fruit), built to be giant (the same leaves, the narrow
 * stalk, more phloem, one fruit); then a recap that reopens the pipes, the flow and the fruit. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'A record pumpkin', beats: ['hook', 'growth'] },
    { title: 'Water in', beats: ['water'] },
    { title: 'Sugar from sunlight', beats: ['leaves', 'phloem'] },
    { title: 'Pressure flow', beats: ['load', 'unload'] },
    { title: 'Built to be giant', beats: ['same', 'stalk', 'more', 'one'] },
    { title: 'Recap', beats: ['r-pipes', 'r-flow', 'r-giant'] },
  ],
};
export default long;
