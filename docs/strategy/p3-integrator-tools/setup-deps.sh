set -e
SP=/tmp/claude-0/-home-user-Archie-and-Anie/637e614a-5bfe-5856-b671-758feab3ad7c/scratchpad
( cd $SP/wt-p3 && npm ci --no-audit --no-fund > $SP/npmci-main.log 2>&1 ) &
( cd $SP/wt-p3-Bb-specs && npm ci --no-audit --no-fund > $SP/npmci-bb.log 2>&1 ) &
wait
for w in wt-p3-Ba-kit wt-p3-C-structure wt-p3-E-platform wt-p3-D-narration wt-p3-G-side wt-p3-A-resolver wt-p3-F-templates wt-p4-pilot; do ln -sfn $SP/wt-p3/node_modules $SP/$w/node_modules; done
echo DONE
