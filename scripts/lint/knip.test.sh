#!/usr/bin/env bash
# Defect fixtures and clean controls for the repository's knip.json. Each case
# is a throwaway project in a temp dir using the real knip.json. No network.
# Run after `npm ci`: bash scripts/lint/knip.test.sh
set -u
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
knip="$root/node_modules/.bin/knip"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
fail=0

# project <name> -> fresh dir with the real config and a used entry file
project() {
  local d="$tmp/$1"; mkdir -p "$d"; cp "$root/knip.json" "$d/knip.json"
  printf '{"name":"fx","private":true,"type":"module"}\n' > "$d/package.json"
  printf '%s\n' "$2" > "$d/index.js"
  echo "$d"
}
# run <name> <dir> <expected exit> <expected output pattern or ''>
run() {
  local out rc; out=$(cd "$2" && "$knip" --no-progress 2>&1); rc=$?
  if [ "$rc" -ne "$3" ]; then echo "FAIL $1: exit $rc, expected $3"; echo "$out" | head -n 8; fail=1; return; fi
  if [ -n "$4" ] && ! grep -qiE "$4" <<<"$out"; then echo "FAIL $1: output lacks /$4/"; echo "$out" | head -n 8; fail=1; return; fi
  echo "ok   $1"
}

d=$(project clean 'console.log(1);');                                       run "clean project"        "$d" 0 ""
d=$(project file 'console.log(1);'); echo 'export const x = 1;' > "$d/orphan.js"
                                                                            run "unused file blocks"   "$d" 1 "unused files"
d=$(project dep 'console.log(1);'); printf '{"name":"fx","private":true,"type":"module","dependencies":{"left-pad":"1.3.0"}}\n' > "$d/package.json"
                                                                            run "unused dependency blocks" "$d" 1 "unused dependencies"
d=$(project exp 'import { a } from "./lib.js"; console.log(a);'); echo 'export const a = 1; export const b = 2;' > "$d/lib.js"
                                                                            run "unused export is advisory" "$d" 0 "unused exports"
d=$(project cyc 'import "./a.js";'); echo 'import "./b.js";' > "$d/a.js"; echo 'import "./a.js";' > "$d/b.js"
                                                                            run "cycles are off in Knip" "$d" 0 ""
exit $fail
