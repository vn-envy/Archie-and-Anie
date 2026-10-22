# The four references

Copied on Thu 22 Oct 2026 (pilot day 1, split plan C.4) from the commits below with `git show <commit>:<path>`.
They are read-only: the pilot never edits them and never adds them to topics/ or examples/. `kit-timeline.json` in each folder is
the kit's own timeline of both cuts, built from the copy on this kit (`node pilot/tools/timelines.mjs --ref <slug>`).
The beat-time gate (S15) compares every compiled spec against it.

| Topic | Copied from | Commit | Role | Note | long / short (s) |
|---|---|---|---|---|---|
| wind-turbine | `marketing/explainers/examples/wind-turbine/` | a00caf3 | design | in tree at 2ec1822 (identical) | 302.997 / 151.538 |
| lava-fountain | `marketing/explainers/topics/lava-fountain/` | 2ec1822 | design | the branch base | 307.966 / 144.8 |
| el-nino | `marketing/explainers/topics/el-nino/` | 43723e1 | test | not in this tree; 43723e1 is not an ancestor of 2ec1822, but its kit/src and tools trees are identical (7d8fc05, 3da3a81) | 319.58 / 151.707 |
| northern-lights | `marketing/explainers/topics/northern-lights/` | 9dd654f | test | in tree at 2ec1822 (identical) | 298.761 / 139.151 |

## Files and their sha256

- `wind-turbine/long.ts`: 1,387 B, `0838f3711f912aacb0875bb87d414b221976ae2ed9d23804852e091830e997ed`
- `wind-turbine/script.md`: 10,999 B, `f4a38d402809914bb10de945fcc6412264a4e77ba2238d941898234b4a753fb7`
- `wind-turbine/short.ts`: 997 B, `3f84aa8b47e4b771fbf23e3245980ccb1d2ed95b1c6f6ce01a37496740b9c867`
- `wind-turbine/topic.json`: 1,466 B, `1af1060130ecebcafe0a7c0a400f4678ff8ee960b3d02e81bbd1741e3378ee41`
- `wind-turbine/turbine.ts`: 13,384 B, `cac8a9bbbadfc86adca5266150ea62e114b2de7ed330b24a3d7b52c82a9d2c00`
- `wind-turbine/world.ts`: 48,109 B, `c48b83a169138bfaf8bf594522ec341dc86f18a4c34eeed15c92923ee21e730d`
- `lava-fountain/long.ts`: 1,057 B, `227356334ab45f04d2679dff10e0dc8396da9cb1836efa19f6a38110bc4a62ee`
- `lava-fountain/script.md`: 28,986 B, `0ced0d0191676d1409d99a5327a707b43df86ca7602f76d34e02a4a37eb8d96c`
- `lava-fountain/short.ts`: 864 B, `c12bf9e0a44e1a2fe405238e44603a59eb3a1c8929e7c36ec54a9d3e4db605fa`
- `lava-fountain/topic.json`: 6,501 B, `f14a4fdcfbedd79921add734165284edc13e60c1da78313956dcc851d4c8d787`
- `lava-fountain/world.ts`: 48,873 B, `702955f226d4429111de6e95b37d5c0e904b2da4702150b9d24897511beb0e11`
- `el-nino/long.ts`: 1,104 B, `436209b889b0b2c6512ab7a725635ece47870f26fbc8cd7a2c6b3240329533dc`
- `el-nino/script.md`: 15,603 B, `264e6fbb3e48544c17677bae3ba9781ec7df7a46f960866a1a7b85a5ef8390f3`
- `el-nino/short.ts`: 986 B, `0875d9d566467bbdda2cc598b03cdea0b6190fb588fe43f4e33abe8e1b318f95`
- `el-nino/topic.json`: 6,309 B, `ad4daeba216989614eb78624f3549176b0f104b7abf955893120504617953918`
- `el-nino/world.ts`: 36,814 B, `b3f1f2e02e58ad7f4a23133e9543a13a3bb2fc338c93206196326c246f0edd54`
- `northern-lights/long.ts`: 938 B, `a3e22e3635c27abb3bf54d07e14338287be109530a2fcc2918e32254ab8c220e`
- `northern-lights/script.md`: 22,834 B, `b4e7ee8821e3c2c085f88290035fc9fd1a3c168cefde64f948a8c0ba4119f9c9`
- `northern-lights/short.ts`: 1,196 B, `ab55005add7a995e36a7663e40b7439f52fae97a6c6e84c04b8995ff7e46190b`
- `northern-lights/sky.ts`: 14,175 B, `2ebf2959d07b3600c5f515aeb8c2a4ad6b7a9b3d635b7161ea8df1980a08811e`
- `northern-lights/space.ts`: 17,929 B, `334dfcf4331617e809355d14af6e879f1bb75a93b1ec3c14dc79134aa094e246`
- `northern-lights/topic.json`: 4,625 B, `da6bf0cfec0634c67dd5c11b700f1633edf1b692affc797b05506bbc1ace0114`
- `northern-lights/world.ts`: 35,199 B, `ddf1824bfff3c97f9f3d061ee83949e918ca65ccd5725b95b54789c892dce11d`

## Kit and QA versions

- **Kit:** `marketing/explainers/kit/src` tree `7d8fc05` at 2ec1822 (last changed in 04e2743, 19 Oct). It is the same tree at 43723e1, so El Niño was made on this kit.
- **Kit sound:** `kit/sound` tree `c4c7cda`. **Tools:** `marketing/explainers/tools` tree `3da3a81` (same at 43723e1).
- **QA:** `tools/qa.mjs` `QA_VERSION = 2` (last changed in ad81b00, 16 Oct). The ledger records lava-fountain, el-nino and northern-lights at qaVersion 2.
- **isogen:** `assets/isometry/source/isogen.js` blob `4ead1e0` (sha256 049a019e...c8e8), the same at both commits.
- **Palettes:** `palettes.json` sha256 38e4dbc5...c377.
- **Baseline QA on this kit:** `node tools/qa.mjs --static lava-fountain` passes all 27 + 26 + 1 checks in 11 s (22 Oct, load 0.55).
- **zod (for kit/spec):** 3.25.76, the product's own pin (root package-lock.json). It is not in the kit's package.json, so the pilot resolves it read-only from the shared install that `marketing/explainers/node_modules` points into (pilot/tools/lib.mjs `sharedNodeModules`). Nothing was installed.
