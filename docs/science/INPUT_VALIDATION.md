# Model Input Validation and Physical Bounds

Scientific functions in `src/engine/climateModels.ts` expose explicit parameter validation helpers (`validateParameterBounds`, `validateGreenhouseInputs`, `validateScenarioInputs`, `validateOceanInputs`) so invalid inputs produce structured diagnostics instead of silent coercion.

## Validation Semantics

- **`error` (Blocking)**: Non-finite values (`NaN`, `Infinity`, `-Infinity`) or values outside physical hard bounds (`hardMin`, `hardMax`), such as negative CO₂ mole fraction, `ECS <= 0`, or non-positive simulation horizon. `valid` becomes `false`.
- **`warning` (Advisory)**: Finite values inside physical hard bounds but outside the model's calibrated educational regime (`calibratedMin`, `calibratedMax`), such as `ECS > 5.5 °C` or `CO₂ > 1200 ppm`. `valid` remains `true`, and the warning is surfaced to callers.

## Hard & Calibrated Bounds (`PHYSICAL_PARAMETER_BOUNDS`)

| Parameter | Unit | Hard Bounds | Calibrated Range |
| --- | --- | --- | --- |
| `co2Ppm` | `ppm` | `150 .. 2500` | `180 .. 1200` |
| `ch4Ppb` | `ppb` | `300 .. 6000` | `500 .. 3500` |
| `n2oPpb` | `ppb` | `180 .. 1000` | `200 .. 600` |
| `aerosolForcingWm2` | `W m^-2` | `-4.0 .. 1.0` | `-2.5 .. 0.5` |
| `albedoDelta` | `dimensionless` | `-0.10 .. 0.10` | `-0.03 .. 0.03` |
| `ecsCelsius` | `degC` | `0.8 .. 8.0` | `1.5 .. 5.5` |
| `horizonYears` | `yr` | `1 .. 300` | `10 .. 200` |
| `baselineEmissionsGtCO2` | `GtCO2 yr^-1` | `0 .. 150` | `10 .. 80` |
| `renewableAdoptionRatePct` | `%` | `0 .. 100` | `0 .. 100` |
