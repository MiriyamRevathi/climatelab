# Shared Units and Dimensional Metadata

ClimateLab enforces explicit physical units and dimensional compatibility checks in `src/engine/climateModels.ts` (`CLIMATE_UNITS`, `convertUnitValue`, `createQuantity`).

## Registered Physical Dimensions

| Dimension | Unit Symbol | SI Reference | Scale to SI | Notes |
| --- | --- | --- | --- | --- |
| `concentration` | `ppm` | `mol/mol` | `1e-6` | Mole fraction in dry air (parts per million) |
| `concentration` | `ppb` | `mol/mol` | `1e-9` | Mole fraction in dry air (parts per billion) |
| `radiative_flux` | `W m^-2` | `W m^-2` | `1` | Effective radiative forcing / heat flux |
| `temperature` | `degC` | `K` | `1` (+273.15 offset) | Absolute Celsius temperature |
| `temperature` | `K` | `K` | `1` | Kelvin thermodynamic temperature |
| `temperature_anomaly` | `delta_degC` | `delta_K` | `1` | Temperature anomaly relative to pre-industrial baseline |
| `energy` | `ZJ` | `J` | `1e21` | Ocean heat content anomaly (Zettajoules) |
| `energy` | `TWh` | `J` | `3.6e15` | Electrical energy generation / demand |
| `mass` | `GtCO2` | `kg` | `1e12` | Gigatonnes of carbon dioxide |
| `mass` | `GtC` | `kg` | `3.6667e12` | Gigatonnes of carbon (44/12 CO2 equivalence) |
| `mass_flux` | `GtCO2 yr^-1` | `GtCO2 yr^-1` | `1` | Annual global emissions rate |
| `length` | `m` | `m` | `1` | Sea-level rise / coastal elevation |
| `length` | `mm` | `m` | `1e-3` | Precipitation depth / millimeter sea level |
| `percentage` | `%` | `1` | `0.01` | Percentage fraction |
| `time` | `yr` | `s` | `3.15576e7` | Julian year (365.25 days) |
| `dimensionless` | `dimensionless` | `1` | `1` | Ratios, albedo deltas, indices |

## Dimensional Compatibility Rules

1. `convertUnitValue(value, fromUnit, toUnit)` rejects non-finite numbers (`NaN`, `Infinity`).
2. Cross-dimension conversions (e.g., `degC` to `ppm`, or absolute `degC` to `delta_degC`) throw explicit dimensional mismatch errors rather than coercing values.
3. Atmospheric CO2 mole fraction <-> cumulative atmospheric CO2 mass uses `PHYSICAL_CONSTANTS.GTCO2_PER_PPM` (`7.81 GtCO2 / ppm`) via `co2PpmToAtmosphericGtCO2` and `atmosphericGtCO2ToCo2Ppm`.
