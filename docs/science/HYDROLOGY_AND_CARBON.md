# Hydrology, Ocean, and Carbon Educational Models

## Precipitation Regimes

ClimateLab models 6 stylized seasonal precipitation regimes (`temperate`, `mediterranean`, `monsoon`, `arid`, `tropical`, `boreal`). Monthly baseline weights sum to `1.0` per regime.

- **Clausius-Clapeyron extreme rainfall scaling**: `((1.07 ^ warmingC) - 1) * 100` (~7%/degC moisture capacity scaling).
- **SPEI-like Drought Proxy**: Standardized difference between projected annual water balance (`P - PET`) and baseline water balance.

## Ocean Sea-Level & Carbon Calculator

- Sea-level rise decomposes into thermosteric, mountain glaciers, Greenland, and Antarctic melt terms.
- Carbon calculator factors are explicitly educational IPCC/EPA-inspired approximations.
