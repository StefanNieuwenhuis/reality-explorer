#!/usr/bin/env bash
# Prints one line per (file, rule) whose suppression count in HEAD exceeds the
# base count (a missing base entry counts as 0). Prints nothing if none grew.
# Usage: baseline-growth.sh <base.json> <head.json>   (needs jq, no network)
set -euo pipefail
jq -n --slurpfile b "$1" --slurpfile h "$2" '
  [ $h[0] | to_entries[] | .key as $f | .value | to_entries[]
    | select(.value.count > ($b[0][$f][.key].count // 0))
    | "\($f) \(.key): \($b[0][$f][.key].count // 0) -> \(.value.count)" ] | .[]'
