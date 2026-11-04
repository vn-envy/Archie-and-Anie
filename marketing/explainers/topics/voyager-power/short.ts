/* The short cut: 9:16, 2:00-2:50 (2:00-2:20 fits X too). A tighter story of the same world: the hook, its own heat,
 * heat to current, and the decline. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A light-day away', beats: ['hook'] },
    { title: 'Its own heat', beats: ['far', { id: 'fuel', items: ['nts', 'pu'] }, 'decay'] },
    { title: 'Heat to current', beats: ['junction', 'seebeck', 'fins'] },
    { title: 'Running down', beats: ['decline'] },
  ],
  xDrop: [],
};
export default short;
