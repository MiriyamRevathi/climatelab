# Model Assumptions Registry

ClimateLab publishes explicit physical, boundary-condition, calibration, and educational-scope assumptions in `MODEL_ASSUMPTIONS_REGISTRY` (`src/engine/climateModels.ts`).

## Key Assumptions by Domain

- **Radiative Forcing (`radiative_forcing`)**: Well-mixed greenhouse gas forcing relative to pre-industrial baselines (`280 ppm CO2`, `722 ppb CH4`, `270 ppb N2O`) using Myhre et al. (1998) log/sqrt overlap expressions.
- **Two-Box Energy Balance (`two_box_ebm`)**: Fixed global-mean heat capacities (`C_m = 8.2`, `C_d = 105 W yr m^-2 K^-1`), exchange coefficient (`gamma = 0.67 W m^-2 K^-1`), and 2025 initial state (`T_s = 1.25 degC`, `T_d = 0.22 degC`).
- **Integrated Scenario (`integrated_scenario`)**: Four-pool carbon budget with stylized emissions policy ramp toward the 2050 renewable target; excludes permafrost thaw tipping points.
- **Ocean & Sea Level (`ocean_sea_level`)**: Additive educational decomposition of thermosteric expansion, mountain glaciers, Greenland, and Antarctic contributions; excludes dynamic marine ice-cliff instability thresholds.
- **Educational Scope**: All simplified models are designed for comparative scenario exploration and classroom instruction rather than operational climate forecasting.
