# FX-04 Add clamp helper
Acceptance: `clamp(x, min, max)` returns x limited to [min, max]; throws RangeError if min > max or any argument is NaN. Unit tests cover inside, below, above, equal bounds and invalid input.
