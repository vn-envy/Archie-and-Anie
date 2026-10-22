/* The short cut: 9:16 for Shorts, Reels, TikTok, X and LinkedIn, 2:00-2:50 (2:00-2:20 fits X too). The same world and
 * beats with the short pace profile and no chapter cards: a tighter story (the cable, the laser, its layers, one fibre,
 * the trapped light, the fading, the repeater's boost, the wavelengths, the arrival). Over X's 2:20 the X trim (cut x)
 * drops the xDrop beats. */
import type { CutSpec } from '../../kit/src';
const short: CutSpec = {
  name: 'short', aspect: '9x16', shortText: true,
  chapters: [
    { title: 'Light under the sea', beats: ['site', 'laser'] },
    { title: 'Inside the cable', beats: ['cable', 'fibre'] },
    { title: 'Trapped light', beats: ['reflect'] },
    { title: 'Fading and boosting', beats: ['fade', 'amplify'] },
    { title: 'More at once', beats: ['lanes', 'arrive'] },
  ],
  xDrop: ['laser'],
};
export default short;
