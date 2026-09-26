# Settings, animated identity and edge accents

| Before | After | Why |
| --- | --- | --- |
| Appearance duplicated between a popover and a long accordion drawer | One settings surface with Canvas, Playback and Details tabs | Each control has one predictable location |
| Settings occupied the full editor height even with little content | Panel hugs content and scrolls internally on short screens | More of the diagram remains visible |
| Static small navigation mark | Approved animated light/dark masters, with static reduced-motion sources | The homepage and studio share the same living identity |
| Flat homepage edges | Libraries.dev BorderBeam on the journey frame, current persona and launch offer | Blue/violet motion marks the surfaces worth exploring |
| Mobile project menu overflowed at 320px; short-height CSS compressed the two-row header | Compact action spacing and preserved 88px header | Every action remains reachable |

The palette rail opens the Canvas tab directly. Page theme and diagram canvas remain independent. Component style continues to drive the connectors and labels. Playback keeps the existing four options, including the full flow after the story. Flow editing, source notes and component-role details remain available under Details. Item inspectors retain their existing editing tools.

Homepage accents use `border-beam@1.4.1` from [Libraries.dev](https://github.com/Jakubantalik/Libraries.dev/tree/main/packages/border-beam), pinned in the lockfile. Explicit application themes avoid relying on the package's system-only auto detection. The effect layer is non-interactive and separate from content; only the selected persona has one. Static colors, restrained strength and an 8-second cycle preserve the blue/violet identity. Decorative animation pauses offscreen and while the page is hidden; hero/carousel pause controls also pause their associated effect. Reduced motion removes animated effect layers while retaining static borders and keyboard focus states.

The MIT license is retained in `public/third-party/border-beam-license.txt`. No paid presets or Pro assets are used.

## Verification

- TypeScript and targeted ESLint pass.
- Studio checks: 19 example round-trips, editing, export parity, import validation and bounded PNG.
- Story checks: 10 graph, import, output escaping and round-trip checks.
- Browser: desktop 1440×900 and phone 320×568; light and dark themes; animated asset paths; independent page/canvas choices; settings content bounds; all three settings tabs; keyboard arrow navigation and Escape focus return; after-story switch; mobile project menu; hero chapter selection and persona changes.
- At 320px all header actions remain within the viewport, the header remains 88px, and settings remain inside the 568px viewport.
- Confirmed exactly three homepage accent layers, one per emphasized surface, with no pointer interception and no page horizontal overflow.
- No generation-provider requests were required.
