/* The long cut: 16:9 for YouTube, about 6:30. The founder set this topic's length on 16 Oct 2026 (6:00-7:00 for this
 * topic only, recorded in topic.json `windows`; QA reads it from there, the house window stays 4:40-5:20). Under the
 * paced kit (the long cut reads at 10 characters a second, labels 1.5 s apart, slow camera moves) the brief's full cut
 * runs 7:25, so it drops only the three lightest beats in the brief's drop order: `plan`, `loop` and `small` (they stay
 * in world.ts; `small` is in the short cut). It keeps the skirt seal, the roll upright, the burn time and every recap
 * line. Seven chapters (each a chapter card and a YouTube chapter), 14 story beats, a 5-line recap that reopens each
 * part, the notice, a 3.5 s hold on the same picture and the end card. This file only chooses and orders beats: their words are in copy.ts,
 * their drawing in world.ts, and the kit times them from the words. */
import type { CutSpec } from '../../kit/src';
const long: CutSpec = {
  name: 'long', aspect: '16x9',
  chapters: [
    { title: 'What Tesla showed', beats: ['demo', 'hop'] },
    { title: "Why speed isn't enough", beats: [{ id: 'wings', items: ['parked', 'v100', 'slow', 'v200', 'chip'] }] },
    // a second more on the fans, half a second on the pressure section (their captions are read before the plates): the fact-check's
    // longer captions elsewhere had brought the long cut to x1.147 the short's seconds per character, under the x1.15
    { title: 'The suction trick', beats: [{ id: 'fans', extra: 1.0 }, { id: 'pressure', extra: .5 }, 'skirts'] },
    { title: 'How much grip', beats: [{ id: 'twog', items: ['chip', 'suck', 'wt', 'grip'] }, 'ceiling'] },
    // the roll before the thrust: the roll lands the car, and the thrust is drawn on it there, on the ground (on the
    // overhang its plume and arrow read as "the thrusters pushed it off", which no source says). The roll beat holds
    // its car until the slowed roll has landed (its action runs a second after its chip)
    { title: 'The thrusters', beats: [{ id: 'coldgas', items: ['noz', 'chip', 'copv'] }, { id: 'roll', extra: .6 }, 'thrust'] },
    { title: 'Why only seconds', beats: ['burn', 'seconds', 'unknowns'] },
    { title: 'Recap', beats: ['r-fans', 'r-wings', 'r-gas', 'r-seconds', 'r-claims', 'notice'] },
  ],
  // the notice and the hold stay on the last picture (holdCam), and the captionless hold is 3.5 s, not 4
  hold: 3.5,
};
export default long;
