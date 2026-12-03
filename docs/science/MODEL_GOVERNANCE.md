# Scientific Model Governance and Review Checklist

All physical, empirical, and statistical models in ClimateLab must satisfy the following governance requirements before changes are merged to `main`.

## 1. Mandatory Documentation per Model

Every scientific model registered in `MODEL_GOVERNANCE_REGISTRY` (`src/engine/climateModels.ts`) and `python_backend/climate_engine.py` must declare:

- **Equation Summary**: Explicit mathematical formulation or numerical integration scheme.
- **Inputs & Outputs**: Symbol, explicit physical unit (`ppm`, `ppb`, `W m^-2`, `degC`, `ZJ`, `GtCO2 yr^-1`, `m`, `%`), and valid physical bounds.
- **Assumptions**: Parameter values, baseline reference periods, and equilibrium/closure conditions.
- **Limitations**: Explicit statement of omitted processes and educational scope (never presented as authoritative IPCC/GCM forecasts).

## 2. Pre-Merge Review Checklist

- [ ] Scientific formulas live in `src/engine/climateModels.ts` or `python_backend/climate_engine.py`, not duplicated in React components.
- [ ] All inputs and outputs carry explicit units and finite-number bounds checks.
- [ ] Synthetic educational datasets remain explicitly labeled and separated from user-imported observations.
- [ ] Deterministic reference cases and physical invariants (conservation, monotonicity, limiting behavior) pass in automated tests.
- [ ] `npm run lint`, `npm run build`, TypeScript unit tests, and `pytest python_backend/tests/test_climate_models.py -v` pass.
