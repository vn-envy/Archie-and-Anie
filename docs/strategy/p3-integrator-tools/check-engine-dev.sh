#!/bin/bash
# check:engine with check-resolver pinned to --dev-only. Fresh dev cases print by id only.
set -o pipefail
cmd=$(node -e 'process.stdout.write(require("./package.json").scripts["check:engine"])')
cmd=${cmd//scripts\/check-resolver.ts/scripts/check-resolver.ts --dev-only}
case "$cmd" in *"check-resolver.ts --dev-only"*) ;; *) echo "check-engine-dev: could not pin check-resolver to --dev-only" >&2; exit 2;; esac
bash -c "$cmd" 2>&1 | sed -u -E 's/^((NEWLY )?(PROHIBITED|WRONG-EXACT) \(fresh dev, profile 2\) [A-Za-z0-9_-]+) .*/\1 [label and pick withheld]/'
