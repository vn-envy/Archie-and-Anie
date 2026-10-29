#!/bin/bash
# Credential-stripping wrapper for WS-C-structure: no tokens, keys or proxy credentials reach the command.
cd /tmp/claude-0/-home-user-Archie-and-Anie/637e614a-5bfe-5856-b671-758feab3ad7c/scratchpad/wt-p3-C-structure || exit 2
exec env -i PATH="/opt/node22/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin" HOME=/root TERM=dumb LANG=C.UTF-8 \
  PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 CI=1 bash -c "$*"
