# Temperature and Historical Dataset Handling

- Built-in datasets (`global_temperature_synthetic`, `historical_climate_proxy_synthetic`, `synoptic_weather_station_synthetic`) carry explicit synthetic educational citations in `DEFAULT_DATASET_CITATIONS`.
- User-imported CSV datasets are validated via `parseCsvWithDiagnostics`, mapped via `inferDatasetColumnMapping`, and stored locally under `data/datasets/*.csv` without modifying built-in synthetic datasets.
