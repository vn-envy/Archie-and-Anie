# Architecture example sources

These Markdown documents are unmodified snapshots of their source repositories. Generated diagram JSON files are derived illustrations, not official project diagrams. Source code is not bundled or executed.

- Deno: https://github.com/denoland/deno/blob/685eb3b4b4ffaf2770480b8a99021e8b03292786/doc/architecture.md (SHA-256 1e9a31ae0259967ffd8cc6a350e7d748d448ca3329786cb378c3fe546ae5f499)
- Tauri: https://github.com/tauri-apps/tauri/blob/0a28d9b7644d2ecf0fa6613f35a8a7aa8b2ea3eb/ARCHITECTURE.md (SHA-256 0424bae5cc6cc9e35cf79bd3f3ab14168dff01ff3c5b2ec34d14c69f70d308d9)
- rust-analyzer: https://github.com/rust-lang/rust-analyzer/blob/fa88768e772857f332bc8383e3a1c5a4212f9a6e/docs/book/src/contributing/architecture.md (SHA-256 c75df88c432dd70eefac08c12d753520d778a0a7d16e322d09175eeedc53e143)
- Lettuce: https://github.com/redis/lettuce/blob/f50f6671dd60da5021312b3f298bc5091f6dff29/.agents/docs/architecture.md (SHA-256 28ee2054a4bbca723e25c2f5c02f436fd91bb6e8be24b0b6977829536f65748c)
- Prometheus: https://github.com/prometheus/prometheus/blob/50461b669f0be3a9f0b31a94f72cde8e98f2779f/documentation/internal_architecture.md (SHA-256 6879f9052b6124657e63728672a5479bfecadcf774129910cd6a9faf32e828af)

Upstream license and notice texts are included in public/examples/licenses/. Prometheus documentation describes version 2.3.1. No affiliation or endorsement is implied.

# Bundled client libraries (video export)

Loaded on demand in the browser for MP4/GIF export only; not part of the Worker bundle.

- mp4-muxer 5.2.2 (https://github.com/Vanilagy/mp4-muxer), MIT License, Copyright (c) 2023 Vanilagy.
- gifenc 1.0.3 (https://github.com/mattdesl/gifenc), MIT License, Copyright (c) 2017 Matt DesLauriers.

Both are distributed under the MIT License:

> Permission is hereby granted, free of charge, to any person obtaining a copy
> of this software and associated documentation files (the "Software"), to deal
> in the Software without restriction, including without limitation the rights
> to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
> copies of the Software, and to permit persons to whom the Software is
> furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all
> copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
> IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
> FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
> AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
> LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
> OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
> SOFTWARE.

# Isometric icon library and kit shapes (LIC-5)

These files are not third-party material. They are listed here because the P2 plan (LIC-5, risk R9) asks for their
terms to be written down before any kit shape is published.

What this covers:

- The 385-icon isometric library: `assets/isometry` (still and animated SVGs in six states, `index.json`,
  `REGISTRY.md` and `guidance.json`), its published copy in `public/icon-library`, the downloadable archives
  `public/archie-anie-icon-library.zip` and `public/archie-anie-all-94-editable-svgs.zip`, and the renderer data built
  from it (`lib/architecture/isometry-data.json` and the per-id art served under `/art/`).
- Its generator, `assets/isometry/source` (`isogen.js` and seven definition files, the source of 193 of the 385
  icons), and its TypeScript port and primitives in `lib/shapes/kit`.
- The kit shapes in `assets/shapes` (gavel, ballot_box, hospital_bed, raindrop, seedling and leaf, and any spec
  retired to `assets/shapes/retired`), and the art drawn from them (`lib/shapes/registry-data.json`,
  `lib/architecture/kit-art.json`).

Origin and rights:

- They are original work, designed and built by the founder, Neekhil, with the help of AI agents working under the
  founder's direction.
- The founder holds the rights. Archie & Anie may use, change, redistribute and relicense them in any form. That
  includes the hosted product, customer exports (PNG, SVG, animated SVG and HTML, embeds, carousel PDF, MP4 and GIF),
  templates and topic packs, and published packages such as the planned CLI, Agent Skill and MCP server.
- Customers may use the icons as they appear in their exports, under the product Terms.

Recorded on 19 Oct 2026 from the founder's statement in chat, quoted verbatim: "all of these icons are designed and
built with me with help for my ai agents so we can change it at will".
