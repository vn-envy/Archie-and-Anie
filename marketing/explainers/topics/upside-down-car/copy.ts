/* Every word on screen, per beat, with its sources: the long caption (brief section 5, verbatim), the short caption
 * (the brief's short-cut table), the claim-status chip and the labels. No timing here: world.ts schedules nothing by
 * hand except a few earliest-offset hints (TIMING) for items that must follow an animation, and the kit times the
 * rest from these words. Source ids are the brief's (section 8); script.md expands them.
 * Word rules (brief section 0 and 7): "showed / demonstrated / unveiled", never "launched"; "fly" only inside an
 * attributed quote; our words are "hop" and "hover"; every number is labelled as Tesla's claim or our estimate. */
export type ItemC = { id: string; text: string; phase?: 'reveal'; until?: 'read' | 'beat' | 'keep' };
export type BeatC = { text: string; short?: string; chip?: string; items?: ItemC[]; src: string };

export const CHIP = { said: 'TESLA SAYS', rep: 'REPORTED', how: 'HOW IT COULD WORK', nd: 'NOT DISCLOSED', saidHow: 'TESLA SAYS + HOW IT COULD WORK' };

export const COPY: Record<string, BeatC> = {
  /* Ch 1 · What Tesla showed */
  demo: {
    text: 'On 15 October 2026, Tesla showed a prototype car hanging upside down from a curved wall.',
    short: 'Tesla showed a prototype hanging upside down from a curved wall. No one was inside.',
    chip: CHIP.rep, src: 'N1, N2, N3, N5, N19',
    items: [{ id: 'nts', text: 'ILLUSTRATION · NOT TO SCALE', phase: 'reveal', until: 'beat' }, { id: 'nob', text: 'NO ONE ON BOARD', until: 'beat' }],
  },
  hop: {
    text: 'Then thrusters pushed it off the wall, rolled it upright, hovered it briefly and set it down.',
    short: 'Then thrusters pushed it off, rolled it upright and set it down.',
    chip: CHIP.rep, src: 'N3, N5, N19',
    items: [{ id: 'mist', text: 'MIST (HOW IT COULD WORK)' }],
  },
  plan: {
    text: 'Two tricks, two systems: fans to grip the wall, squeezed-gas thrusters to hop.',
    chip: CHIP.said, src: 'T3, T6, N5, N2',
    items: [{ id: 'fans', text: 'SUCTION FANS' }, { id: 'gas', text: 'GAS TANKS + THRUSTERS' }],
  },
  /* Ch 2 · Why speed isn't enough */
  loop: {
    text: 'Speed can hold a car on a loop: about 36 km/h atop a 10 m one. But this car stopped.',
    chip: CHIP.rep, src: 'C1 (sqrt(9.81 x 10) = 9.9 m/s = 36 km/h); stop: N3, N5, N8, N9',
    items: [{ id: 'v36', text: '36 km/h · 10 m LOOP' }, { id: 'stop', text: 'STOPPED', until: 'beat' }],
  },
  wings: {
    text: 'Wings press a car down only while it moves. An F1 car needs about 200 km/h to match its weight.',
    short: 'Wings only push down at speed. Parked, they make nothing.',
    src: 'R5, R13, R14',
    items: [{ id: 'parked', text: 'PARKED: 0' }, { id: 'v100', text: '100 km/h' }, { id: 'slow', text: 'AIR SLOWED ×10', until: 'beat' }, { id: 'v200', text: '200 km/h ≈ ITS WEIGHT' }],
  },
  /* Ch 3 · The suction trick */
  fans: {
    text: "Tesla calls it a 'multi-mode suction system': fans pull air out from under the car.",
    short: 'Tesla says fans suck the air out from under the car.',
    chip: CHIP.said, src: 'N5, N2, N11',
  },
  pressure: {
    text: 'The air outside now presses harder than the thinner air underneath, pinning the car on.',
    chip: CHIP.how, src: 'standard physics; R4',
    items: [{ id: 'sec', text: 'SECTION · NOT TO SCALE', phase: 'reveal', until: 'keep' }],
  },
  small: {
    text: 'It takes little: about 5% less pressure under a 4 m² floor holds a 2-tonne car.',
    short: 'About 5% less pressure under the floor holds a 2-tonne car.',
    chip: CHIP.how, src: 'C1 (19.6 kN / 4 m² = 4.9 kPa, about 5% of 101 kPa)',
    items: [{ id: 'sec', text: 'SECTION · NOT TO SCALE', phase: 'reveal', until: 'read' }, { id: 'atm', text: '1 ATM' }, { id: 'less', text: 'ABOUT 5% LESS' }, { id: 'area', text: '4 m² · 2 t (ASSUMED)' }],
  },
  skirts: {
    text: 'Skirts seal the edges, so the fans only replace air that leaks in. A tighter seal needs less power.',
    chip: CHIP.how, src: 'P1, C1',
    items: [{ id: 'gap', text: 'GAP (EXAGGERATED)' }, { id: 'p5', text: '5 mm · 1 × POWER' }, { id: 'p20', text: '20 mm · ABOUT 4 ×' }],
  },
  /* Ch 4 · How much grip */
  twog: {
    text: "Tesla's vehicle engineering VP said it can 'pull up to 2 Gs': suction of twice the car's weight.",
    short: 'Tesla claims up to 2 g of suction. Upside down, that still leaves road-like grip.',
    chip: CHIP.said, src: 'N7, N8, N3',
    items: [{ id: 'suck', text: 'SUCTION 2 W' }, { id: 'wt', text: 'WEIGHT' }, { id: 'grip', text: 'GRIP' }],
  },
  ceiling: {
    text: 'Upside down, gravity cancels half of that, so the tyres press on about as hard as on a road.',
    chip: CHIP.how, src: 'C1',
    items: [{ id: 'suck', text: 'SUCTION 2 W' }, { id: 'wt', text: 'WEIGHT 1 W' }, { id: 'net', text: '2 W − 1 W = 1 W ON THE TYRES' }],
  },
  /* Ch 5 · The thrusters */
  coldgas: {
    text: 'To leave the wall it fires cold-gas thrusters: squeezed gas rushing out of nozzles, no flame.',
    short: 'To hop, it fires cold-gas thrusters: squeezed gas, no flame.',
    chip: CHIP.said, src: 'T3, T6, N2, R1',
    items: [{ id: 'noz', text: 'NOZZLE · SCHEMATIC', phase: 'reveal' }, { id: 'copv', text: 'COPV TANKS · ABOUT 600 L' }],
  },
  thrust: {
    text: 'Tesla quoted over 80 kN of thrust: about four times the weight of a 2-tonne car.',
    chip: CHIP.said, src: 'N6, N10, R2 (80 kN / 19.6 kN = 4.1)',
    items: [{ id: 'thr', text: 'THRUST 4 W' }, { id: 'wt', text: 'WEIGHT 1 W' }, { id: 'mass', text: '2 t (ASSUMED)' }],
  },
  roll: {
    text: 'Thrusters around the edge push in opposite directions to roll the car upright in mid-air.',
    chip: CHIP.saidHow, src: 'T6, N7, N15, R1',
  },
  /* Ch 6 · Why only seconds */
  burn: {
    text: 'Cold gas is a weak fuel. At 80 kN, more than 100 kg of gas rushes out every second.',
    chip: CHIP.how, src: 'R1, R3, R6, C1 (80 kN / (9.81 x 71 s) = 115 kg/s)',
    items: [{ id: 'rate', text: 'ABOUT 115-160 kg/s (ESTIMATE)' }],
  },
  seconds: {
    text: '600 litres holds roughly 180 to 300 kg of gas: about 1 to 3 seconds at full thrust.',
    short: "At Tesla's quoted 80 kN, the gas runs out in seconds. Hops, not flights.",
    chip: CHIP.how, src: 'R7, C1 (0.6 m³ x 302-498 kg/m³ = 181-299 kg)',
    items: [{ id: 'gas', text: 'GAS', until: 'beat' }, { id: 'pnd', text: 'PRESSURE NOT DISCLOSED' }, { id: 'pas', text: '300-700 bar ASSUMED' }],
  },
  unknowns: {
    text: "Tesla hasn't published the car's weight, tank pressure, flight time or refill time.",
    short: "Tesla hasn't published weight, pressure or flight time. Every number is a claim.",
    chip: CHIP.nd, src: 'N2; research notes',
    items: [{ id: 'nm', text: 'MASS: NOT DISCLOSED' }, { id: 'np', text: 'TANK PRESSURE: NOT DISCLOSED' }, { id: 'nf', text: 'FLIGHT TIME: NOT DISCLOSED' }, { id: 'nr', text: 'REFILL TIME: NOT DISCLOSED' }],
  },
  /* Ch 7 · Recap (5 lines, each reopening its part), then the notice */
  'r-fans': { text: 'Fans pull air from under the car. The air outside pins it to the wall.', src: 'N5; physics' },
  'r-wings': { text: 'Wings need speed. Fans work standing still.', src: 'R5, P2' },
  'r-gas': { text: 'Squeezed gas rushing out of nozzles pushes the car. No flame.', src: 'R1, T6' },
  'r-seconds': { text: 'Cold gas runs out in seconds: hops, not flights.', src: 'C1', items: [{ id: 'gas', text: 'GAS', until: 'beat' }] },
  'r-claims': { text: "Every number here is Tesla's claim until someone independent tests it.", src: 'brief section 7.6' },
  notice: {
    text: 'Independent explainer. Not affiliated with, sponsored or endorsed by Tesla, Inc.',
    short: 'Independent explainer. Not affiliated with Tesla.',
    src: 'brief section 7.1',
  },
  /* spare beats (brief section 5: add in order history, land, refill if the long cut is under 4:45) */
  history: {
    text: "Fan cars aren't new: racers used them in 1970 and 1978. In 2025, one drove upside down.",
    src: 'R11, R12, R9',
    items: [{ id: 'y70', text: '1970 · 2 FANS, PLASTIC SKIRTS' }, { id: 'y78', text: '1978 · WON ITS ONLY GRAND PRIX' }, { id: 'y25', text: '2025 · UPSIDE DOWN FROM A STANDSTILL' }],
  },
  land: {
    text: 'Just before touchdown, the jets fire downward again to soften the landing.',
    chip: CHIP.rep, src: 'N5, N19',
  },
  even: {
    text: 'Every pipe from the tanks is reportedly the same length, or uneven gas flow would twist the car.',
    chip: CHIP.rep, src: 'N4',
  },
  hover: {
    text: 'Hovering a 2-tonne car takes about 30 kg of gas a second, so a hover lasts seconds too.',
    chip: CHIP.how, src: 'C1',
    items: [{ id: 'h30', text: 'ABOUT 30 kg/s (ESTIMATE)' }],
  },
  refill: {
    text: 'Tesla says the tanks refill with air. Squeezing it back in costs tens of kWh, by our estimate.',
    chip: CHIP.saidHow, src: 'N2, N5, C1',
    items: [{ id: 'kwh', text: 'AT LEAST ABOUT 35-40 kWh (ESTIMATE)' }],
  },
};
