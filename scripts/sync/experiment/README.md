# Local semantic diff experiment

These scripts support the 27 September 2026 source-bound diagram experiment. They do not change the production provider or publish diagrams. Run commands from the app checkout with Node.js 22.13 or later, the installed app dependencies and a local `tsx` loader available. Python reporting uses the standard library.

## Offline checks

These commands make no provider requests and need no API credentials:

```sh
node --import tsx scripts/sync/semantic-engine-check.ts
node --import tsx scripts/sync/experiment/audit-check.ts
node node_modules/typescript/bin/tsc --noEmit
```

The transport suite injects dummy credentials and mocks `fetch`; it bypasses the live API constructor. The older `scripts/sync/check.ts` suite also needs the separate five-case `github-sync-fixtures` dataset. It is not part of the 50-case semantic result bundle; do not mistake its default path for an installed dependency.

After extracting the evidence bundle, pass its directory explicitly to rebuild reports without network access:

```sh
python3 scripts/sync/experiment/summarize.py /path/to/evidence --phases main ablation
python3 scripts/sync/experiment/gallery.py /path/to/evidence main
node scripts/sync/experiment/exports.cjs /path/to/evidence main
```

Report regeneration writes derived files into that directory. Use a working copy to preserve the published checksums. Corpus Python scripts resolve authoring paths from `__file__`; their fetch steps use public GitHub network requests, while their build steps consume local snapshots.

## Explicit live runs

The API adapter reads `OPENAI_API_KEY`, `DEEPSEEK_API_KEY` and `TYPESAFE_API_KEY` from the process environment. It optionally reads the exact file selected by `SYNC_EXPERIMENT_ENV_FILE`, with process environment values taking precedence. It never searches for `.env.local` or a private configuration directory. Keep credentials and env files out of Git.

Main, challenge and fallback runners require explicit live invocation. The diagnostic also refuses to run without `--live`:

```sh
node --import tsx scripts/sync/experiment/diagnose.ts --live
```

Live commands can incur provider charges. They retain the experiment's dispatch guard and per-request usage ledger; that guard is not a hard invoice ceiling. Use a separate output directory for new experiments and review each runner's arguments before dispatching.

## Historical provenance

Publication portability edits change credential lookup and diagnostic invocation without rerunning the experiment. Historical `frozen-code/` snapshots, manifests, source cases and ledger records retain their original hashes. Those hashes can differ from the current runnable scripts; do not replace them with hashes of the publication version or imply that the revised scripts generated the historical results.
