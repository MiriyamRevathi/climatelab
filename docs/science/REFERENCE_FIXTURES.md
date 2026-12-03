# Deterministic Reference Test Fixtures

Deterministic reference fixtures in `src/engine/climateModels.ts` (`DETERMINISTIC_REFERENCE_FIXTURES` and `verifyReferenceFixtures`) anchor core model equations against exact analytical and baseline numerical cases.

## Registered Reference Cases

| Fixture ID | Model | Physical Benchmark | Expected Output |
| --- | --- | --- | --- |
| `rf_preindustrial_baseline` | `radiative_forcing` | Pre-industrial baseline (`280 ppm CO2`, `722 ppb CH4`, `270 ppb N2O`, `0` aerosol/albedo) | `totalWm2 = 0 W m^-2`, `equilibriumWarmingC = 0 degC` |
| `rf_doubled_co2` | `radiative_forcing` | Doubled CO₂ (`560 ppm`, pre-industrial CH₄/N₂O, `ECS = 3.0 degC`) | `co2Wm2 = 3.708 W m^-2`, `equilibriumWarmingC = 3.007 degC` |
| `ols_exact_affine` | `linear_regression` | Exact line `y = 2x + 1` over `x = [1, 2, 3, 4]` | `slope = 2`, `intercept = 1`, `rSquared = 1` |
