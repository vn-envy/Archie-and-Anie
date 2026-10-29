#!/bin/bash
# Two machine-wide slots for builds, browser runs and renders. Usage: heavy.sh <command...>
L=/tmp/claude-0/-home-user-Archie-and-Anie/637e614a-5bfe-5856-b671-758feab3ad7c/scratchpad/p3-tools/locks
while true; do
  for i in 1 2; do
    flock -n -E 99 "$L/slot$i" nice -n 5 "$@"; rc=$?
    [ $rc -ne 99 ] && exit $rc
  done
  sleep 5
done
