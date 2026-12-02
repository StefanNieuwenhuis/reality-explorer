#!/usr/bin/env bash
# Deterministic tests for verdict.jq. No network, no LLM. Run: bash verdict.test.sh
set -u
here=$(cd "$(dirname "$0")" && pwd)
A=$(printf 'a%.0s' {1..40}); B=$(printf 'b%.0s' {1..40}); C=$(printf 'c%.0s' {1..40}); D=$(printf 'd%.0s' {1..40})
fail=0
c() { jq -cn --arg a "$1" --arg b "$2" '{author:{login:$a},body:$b}'; }
hdr() { printf '<!-- review-task:v1 sha=%s verdict=%s cycle=1 -->\n%s' "$1" "$2" "${3:-}"; }
# t <name> <expect-mergeable> <expect-escalate> <head> <comment-json>...
t() {
  local name=$1 em=$2 ee=$3 head=$4; shift 4
  local out
  out=$(jq -cn --arg h "$head" --argjson cs "[$(IFS=,; echo "$*")]" '{headRefOid:$h,comments:$cs}' | jq -f "$here/verdict.jq" --arg owner own) || { echo "FAIL $name: jq error"; fail=1; return; }
  if [ "$(jq .mergeable <<<"$out")" = "$em" ] && [ "$(jq .escalate <<<"$out")" = "$ee" ]; then echo "ok   $name"; else echo "FAIL $name: $out"; fail=1; fi
}
clean='- F1 | low | a.ts:1 | nit | fix'
t "valid PASS"                 true  false $A "$(c own "$(hdr $A PASS "$clean")")"
t "missing verdict"            false false $A
t "stale after HEAD change"    false false $B "$(c own "$(hdr $A PASS)")"
t "forged non-owner PASS"      false false $A "$(c evil "$(hdr $A PASS)")"
t "BLOCK verdict"              false false $A "$(c own "$(hdr $A BLOCK)")"
t "malformed short sha"        false false $A "$(c own "$(hdr abc123 PASS)")"
t "PASS lists critical row"    false false $A "$(c own "$(hdr $A PASS '- F1 | critical | a.ts:1 | e | f')")"
t "PASS lists high row"        false false $A "$(c own "$(hdr $A PASS '- F1 | high | a.ts:1 | e | f')")"
t "PASS lists medium MATERIAL only" false false $A "$(c own "$(hdr $A PASS '- F1 | medium MATERIAL | a.ts:1 | e | f')")"
t "PASS lists plain medium"    true  false $A "$(c own "$(hdr $A PASS '- F1 | medium | a.ts:1 | e | f')")"
t "later BLOCK overrides PASS" false false $A "$(c own "$(hdr $A PASS)")" "$(c own "$(hdr $A BLOCK)")"
t "3 blocked reviews escalate" false true  $D "$(c own "$(hdr $A BLOCK)")" "$(c own "$(hdr $B BLOCK)")" "$(c own "$(hdr $C BLOCK)")"
t "PASS after 2 blocks ok"     true  false $C "$(c own "$(hdr $A BLOCK)")" "$(c own "$(hdr $B BLOCK)")" "$(c own "$(hdr $C PASS)")"
exit $fail
