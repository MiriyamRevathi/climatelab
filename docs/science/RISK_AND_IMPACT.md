# Climate Risk and Impact Analytics

- **Hazard Normalization (`HAZARD_WEIGHTING_METADATA`)**: Each of the 5 hazard dimensions is normalized to `[0, 100]` and averaged with equal weights (`0.20` each).
- **Adaptation Mitigation**: `adaptFactor = 1 - 0.45 * (adaptationInvestmentPct / 100)` caps maximum educational adaptation mitigation at 45%.
- **Scope**: Composite indices are educational relative-exposure indicators rather than insured asset-loss forecasts.
