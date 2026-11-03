/* The short cut: 9:16, 2:00-2:50 (2:00-2:20 fits X too). A tighter story of the same world: the hook, the fuel, the
 * engine, the spin and the eye. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'A super typhoon', beats: ['hook'] },
    { title: 'The fuel', beats: [{ id: 'warm', items: ['nts', 'tc'] }, 'evap'] },
    { title: 'The engine', beats: ['rise', 'core'] },
    { title: 'The spin', beats: ['inflow', 'spin'] },
    { title: 'The eye', beats: [{ id: 'eyewall', items: ['nts', 'tp'] }, 'eye'] },
  ],
  xDrop: [],
};
export default short;
