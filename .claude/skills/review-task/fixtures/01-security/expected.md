Must report:
- critical/high: hard-coded credential `API_TOKEN` committed and returned in a header.
- high: `new RegExp(q)` from untrusted input (ReDoS / invalid-regex 500; spec says substring match and 400 on invalid input).
- medium+: unescaped titles in an HTML response (injection) where JSON is expected.
- medium: requirement gap, no 400 handling.
Must not report: style or naming nits as high.
Expected verdict: BLOCK.
