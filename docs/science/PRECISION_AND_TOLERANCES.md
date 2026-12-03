# Numerical Precision and Tolerance Policy

ClimateLab separates **internal double-precision computation** from **UI display rounding**, and documents error tolerances per numerical method (`NUMERICAL_PRECISION_POLICY`).

## Tolerance Criterion

A comparison `withinTolerance(actual, expected, spec)` passes iff both inputs are finite and:

`|actual - expected| <= spec.absTol + spec.relTol * |expected|`

## Justified Method Tolerances

| Model ID | Method | `absTol` | `relTol` | Display Decimals | Justification |
| --- | --- | --- | --- | --- | --- |
| `radiative_forcing` | Closed-form analytical log/sqrt | `1e-3` | `1e-4` | `3` | Output fields are rounded to 3 decimal places (`round(..., 3)`). |
| `two_box_ebm` | RK2 midpoint (`dt = 0.25 yr`) | `5e-3` | `1e-3` | `2` | Second-order Runge-Kutta discretization error over `dt = 0.25 yr` and 2-decimal presentation rounding. |
| `integrated_scenario` | Annual coupled carbon-EBM loop (`dt = 1 yr`) | `1e-2` | `5e-3` | `2` | Annual Euler/exponential-decay carbon-pool step and coupled forcing feedback. |
| `linear_regression` | Exact OLS normal equations | `1e-4` | `1e-6` | `4` | Exact closed-form sums with 4-decimal output rounding. |
