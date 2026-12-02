#!/usr/bin/env bash
# Defect fixtures and clean controls for the maintainability and layer rules in
# eslint.config.mjs. No network. Run after `npm ci`: bash scripts/lint/rules.test.sh
set -u
here=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$here/../.." && pwd)
cd "$root" || exit 1
fail=0

# lint <virtual path> <stdin file> -> rule ids reported, one per line.
# Fails closed: exit status above 1, unparsable output or fatal (parse) messages
# make the whole test fail instead of reading as "no violations".
lint() {
  local out rc
  out=$(node_modules/.bin/eslint --stdin --stdin-filename "$1" --format json < "$2" 2>/dev/null); rc=$?
  if [ "$rc" -gt 1 ]; then echo "eslint exited $rc for $1" >&2; return 2; fi
  printf '%s' "$out" | node -e '
    let r; try { r = JSON.parse(require("fs").readFileSync(0, "utf8")); } catch { process.exit(2); }
    if (!Array.isArray(r) || r.length !== 1) process.exit(2);
    for (const m of r[0].messages) { if (m.fatal) process.exit(2); if (m.ruleId) console.log(m.ruleId); }
  ' || { echo "unusable eslint output for $1" >&2; return 2; }
}
# expect <name> <virtual path> <stdin file> <rule id>
expect() {
  local ids; ids=$(lint "$2" "$3") || { echo "FAIL $1: eslint crashed or output unusable"; fail=1; return; }
  if grep -qx "$4" <<<"$ids"; then echo "ok   $1"; else echo "FAIL $1: expected $4"; fail=1; fi
}
# clean <name> <virtual path> <stdin file>
clean() {
  local ids; ids=$(lint "$2" "$3") || { echo "FAIL $1: eslint crashed or output unusable"; fail=1; return; }
  local hit; hit=$(grep -E '^(complexity|max-depth|max-params|max-lines|max-lines-per-function|no-restricted-imports)$' <<<"$ids" || true)
  if [ -z "$hit" ]; then echo "ok   $1"; else echo "FAIL $1: unexpected $hit"; fail=1; fi
}

f="$here/fixtures"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

expect "complexity"                   components/fixture.tsx "$f/complexity.fixture" complexity
expect "max-depth"                    components/fixture.tsx "$f/depth.fixture" max-depth
expect "max-params"                   components/fixture.tsx "$f/params.fixture" max-params
expect "content -> components"        content/fixture.ts "$f/import-content-to-components.fixture" no-restricted-imports
expect "content -> app (alias)"       content/fixture.ts "$f/import-content-to-app-alias.fixture" no-restricted-imports
expect "components -> app"            components/layout/fixture.tsx "$f/import-components-to-app.fixture" no-restricted-imports
expect "components -> app (alias)"    components/layout/fixture.tsx "$f/import-components-to-app-alias.fixture" no-restricted-imports
expect "content -> app (relative)"    content/fixture.ts "$f/import-content-to-app.fixture" no-restricted-imports
expect "components -> app (normalized)" components/layout/fixture.tsx "$f/import-components-to-app-normalized.fixture" no-restricted-imports
expect "content -> app (normalized)"  content/fixture.ts "$f/import-content-to-app-normalized.fixture" no-restricted-imports
expect "inline disable is ignored"    components/fixture.tsx "$f/inline-disable.fixture" max-params

# Size rules: generate 401-line file and 151-line function.
{ echo 'export const lines = ['; for i in $(seq 1 399); do echo "  $i,"; done; echo '];'; } > "$tmp/lines.fixture"
expect "max-lines"                    components/fixture.tsx "$tmp/lines.fixture" max-lines
{ echo 'export function big(): number {'; echo '  let n = 0;'; for i in $(seq 1 150); do echo "  n += $i;"; done; echo '  return n;'; echo '}'; } > "$tmp/fn.fixture"
expect "max-lines-per-function"       components/fixture.tsx "$tmp/fn.fixture" max-lines-per-function

# Clean controls, including allowed directions and look-alike specifiers.
clean "clean component"               components/fixture.tsx "$f/clean.fixture"
clean "clean content"                 content/fixture.ts "$f/clean.fixture"
clean "look-alikes (components)"      components/layout/fixture.tsx "$f/clean-lookalike.fixture"
clean "look-alikes (content)"         content/fixture.ts "$f/clean-lookalike.fixture"
printf 'import Hero from "../../components/journeys/Hero";\nexport const x = Hero;\n' > "$tmp/ok-app-to-components.fixture"
clean "app -> components allowed"     app/fixture.tsx "$tmp/ok-app-to-components.fixture"
printf 'import { journeys } from "../../content/journeys";\nexport const x = journeys;\n' > "$tmp/ok-components-to-content.fixture"
clean "components -> content allowed" components/layout/fixture.tsx "$tmp/ok-components-to-content.fixture"

exit $fail
