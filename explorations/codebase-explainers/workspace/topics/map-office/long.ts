/* The long cut: 16:9, a feature explainer of about 3:00-3:30 for docs, pull requests and onboarding (topic.json windows).
 * One request through the map office: two ways in, every part cites a line, what the check proves, when it fails, and
 * the turn into the code. */
import type { CutSpec } from 'isometric-explainers/kit';
const long: CutSpec = {
  name: 'long', aspect: '16x9', chapterCards: false, push: 0, hold: 1.5,
  chapters: [
    { title: 'The question', beats: ['hook'] },
    { title: 'Two ways in', beats: ['traced', 'stamped'] },
    { title: 'Cite a line', beats: ['towns', 'back', 'dashed', 'limit'] },
    { title: 'When it fails', beats: ['across'] },
    { title: 'In the code', beats: ['code'] },
  ],};
export default long;
