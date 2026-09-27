# Studio simplification (G2.2): Play, Customize, Share

27 September 2026. Measured with Playwright on the built Worker (`npm run build && npm run cf:local`). The count is the interactive controls visible in the studio on arrival: buttons, selects, tabs, inputs and links, excluding the diagram's own components.

| Viewport | Before | After |
| --- | ---: | ---: |
| 1440 × 900, on arrival (playing) | 28 | **19** |
| 390 × 844, on arrival (playing) | 26 | **17** |

## What changed

- **Header.** SVG, PNG, Animation and Video became one **Download** menu, with Video · MP4 or GIF first. The header now holds:
  - the mode menu: Full flow, Story or **Edit** (renamed from Compose);
  - Download;
  - **Share**;
  - Project.
- **Rail while playing.** Edit, Source, Story outline and **Customize**. Select, Pan, Add, Connect, Undo and Redo appear only in Edit mode, where they are used.
- **One Customize entry.** "Appearance" and "Advanced settings" opened the same drawer. They are now one button.
- **Named looks.** Page theme, canvas theme and component style used to be three separate choices. Customize now opens on four looks that set all three at once:
  - Ink on dark
  - Ink on paper
  - Colour on dark
  - Colour on light

  The per-layer controls are under **Advanced**.
- **One flow selector at a time.** Playing modes use the timeline's selector. Edit mode hides the timeline, so it keeps one selector in Customize → Details. The copy in the connection inspector was removed.
- **Video from the share post kit.** The post kit's Video button opens the video dialog with the preset for that network:
  - X: 16:9
  - LinkedIn: 4:5
  - README: GIF
  - other networks: 9:16

Checked at both viewports:
- The looks apply.
- The Download menu lists all four exports.
- Edit mode shows the editing tools.
- Exactly one flow selector is visible in each mode.
- The streamed build-up still plays on the canvas.

## Not done

- **User test.** The roadmap's "done when" is a test with five first-time users reaching play and share without help. That has not been run.
- **Story outline.** It can still be reached from both the rail and the drawer's tabs.
