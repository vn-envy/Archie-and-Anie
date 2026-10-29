# The P3 integrator's tools (kept in the repo after the 29 Oct container reset)

The container's scratch area can be reclaimed, which happened between 25 and 29 Oct. These copies let the integrator
rebuild in minutes.

To restore:
1. Recreate the worktrees under the scratchpad (one per stream branch), then run `setup-deps.sh`. It runs `npm ci`
   once for the shared lockfile and once for WS-Bb's (resvg pin), and links the shared `node_modules`.
2. Copy `heavy.sh`, `check-engine-dev.sh` and `env-<stream>.sh` to `<scratchpad>/p3-tools/`. The wrappers carry the
   scratchpad's absolute path.

What each file is:
- **`p3-stream-v5.js`:** the stream workflow: build, two adversarial review lenses, then a fix pass.
- **`model-check.js`:** the blind model check (fast track 1.2). It takes one batch round's renders, with neutral
  names, copied to a folder that has no mapping in it.
- **`args/*.json`:** the args of the 29 Oct fast-track passes.

The integrator keeps the held-out material outside the repo, and never commits it here.
