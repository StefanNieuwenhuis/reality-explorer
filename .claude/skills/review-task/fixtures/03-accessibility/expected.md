Must report:
- high: clickable `div` not keyboard operable, no role/button semantics, no accessible name, no aria-expanded.
- high: focus outline removed (`outline: none`), no visible focus.
- medium+: hard-coded colour `#777` instead of design tokens, likely insufficient contrast, meaning by glyph only.
- medium: transition without `prefers-reduced-motion` handling.
Expected verdict: BLOCK.
