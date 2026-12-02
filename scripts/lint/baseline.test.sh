#!/usr/bin/env bash
# Tests suppression-growth detection against the committed, non-empty baseline
# (eslint-suppressions.json) used as the base. No network; needs jq.
set -u
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
base="$root/eslint-suppressions.json"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
fail=0

# The baseline must be non-empty, or the tests below prove nothing.
if [ "$(jq 'length' "$base")" -lt 1 ]; then echo "FAIL baseline is empty"; exit 1; fi
read -r file rule count < <(jq -r 'to_entries[0] | .key as $f | .value | to_entries[0] | "\($f) \(.key) \(.value.count)"' "$base")

# check <name> <head json> <expected: grow|same>
check() {
  printf '%s' "$2" > "$tmp/head.json"
  local out; out=$("$here/baseline-growth.sh" "$base" "$tmp/head.json") || { echo "FAIL $1: script error"; fail=1; return; }
  if [ "$3" = grow ] && [ -n "$out" ]; then echo "ok   $1"
  elif [ "$3" = same ] && [ -z "$out" ]; then echo "ok   $1"
  else echo "FAIL $1: expected $3, got '$out'"; fail=1; fi
}

check "unchanged baseline"          "$(cat "$base")" same
check "count increased"             "$(jq --arg f "$file" --arg r "$rule" '.[$f][$r].count += 1' "$base")" grow
check "count decreased"             "$(jq --arg f "$file" --arg r "$rule" '.[$f][$r].count -= 1' "$base")" same
check "baseline emptied"            '{}' same
check "new rule in baselined file"  "$(jq --arg f "$file" '.[$f]["complexity"] = {count: 1}' "$base")" grow
check "new file"                    "$(jq --arg r "$rule" '.["components/New.tsx"][$r] = {count: 1}' "$base")" grow
check "new file in scripts (.mjs)"  "$(jq '.["scripts/x.mjs"]["max-lines"] = {count: 1}' "$base")" grow
exit $fail
