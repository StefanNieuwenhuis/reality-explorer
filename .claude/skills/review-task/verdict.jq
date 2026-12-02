# Usage: gh pr view <n> --json headRefOid,comments | jq -f verdict.jq --arg owner <login>
# Valid verdicts: comments by <owner> with a full-SHA marker. Only the last one for headRefOid counts; others are stale.
# A PASS whose body still lists a blocking finding row (critical | high | medium MATERIAL) is rejected.
.headRefOid as $h
| [ .comments[]
    | select(.author.login == $owner)
    | . as $c
    | ($c.body | capture("^<!-- review-task:v1 sha=(?<sha>[0-9a-f]{40}) verdict=(?<v>PASS|BLOCK) cycle=(?<c>[0-9]+) -->")?)
    | select(. != null)
    | . + { blocking: ([ $c.body | scan("(?m)^- [^|\\n]*\\| (?:critical|high|medium MATERIAL) \\|") ] | length) } ] as $all
| ([ $all[] | select(.sha == $h) ] | last // null) as $cur
| ([ $all[] | select(.v == "BLOCK") | .sha ] | unique | length) as $blocks
| { head: $h,
    current: ($cur.v // "NONE"),
    blockingRows: ($cur.blocking // 0),
    blockedReviews: $blocks,
    mergeable: ($cur.v == "PASS" and $cur.blocking == 0),
    escalate: ($blocks >= 3 and ($cur.v != "PASS")) }
