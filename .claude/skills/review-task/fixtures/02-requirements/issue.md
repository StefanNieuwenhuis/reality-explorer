# FX-02 Clamp orbital period input
Acceptance: `orbitalPeriod(a)` returns T = 2π·sqrt(a³/μ) in seconds for semi-major axis a in metres around the Sun (μ = 1.32712440018e20 m³/s²). Throw RangeError if a <= 0 or not finite. Include unit tests for Earth (≈3.156e7 s) and invalid input.
