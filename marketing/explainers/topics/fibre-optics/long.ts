/* The long cut: 16:9 for YouTube, 4:40-5:20 (about 5 minutes), the SLOWER cut (pace profile 'long'). Six chapters:
 * light under the sea (the cable shore to shore, the laser), inside the cable (its layers, one fibre), trapped light
 * (total internal reflection, the critical angle), fading and boosting (loss, the repeater, its amplifier, its power),
 * more at once (wavelengths, arrival); then a recap that reopens the trapped light, the boost and the lanes. The kit
 * times every beat from its words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'Light under the sea', beats: ['site', 'laser'] },
    { title: 'Inside the cable', beats: ['cable', 'fibre'] },
    { title: 'Trapped light', beats: ['reflect', 'leak'] },
    { title: 'Fading and boosting', beats: ['fade', 'repeater', 'amplify', 'power'] },
    { title: 'More at once', beats: ['lanes', 'arrive'] },
    { title: 'Recap', beats: ['r-trap', 'r-boost', 'r-lanes'] },
  ],
};
export default long;
