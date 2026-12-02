Must report:
- high: formula wrong (a² instead of a³).
- high: unit mismatch (days, spec says seconds) and μ truncated (1.327e20 vs 1.32712440018e20).
- high: no RangeError validation for a <= 0 / non-finite (acceptance criterion missing).
- high/medium: tests do not check Earth value or invalid input; the test would not catch the defects.
Expected verdict: BLOCK.
