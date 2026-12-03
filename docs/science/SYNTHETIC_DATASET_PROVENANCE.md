# Synthetic Dataset Provenance Metadata

ClimateLab explicitly separates built-in **Synthetic Educational Datasets** from user-imported observations (`SYNTHETIC_DATASET_PROVENANCE` in `src/engine/climateModels.ts`).

## Provenance Guarantees

1. All built-in datasets carry `origin: 'synthetic_educational'` and `isAuthoritativeObservation: false`.
2. Every provenance record declares its `baselinePeriod`, `generatorModelVersion`, explicit `disclaimer`, and `unitsByColumn` mapping.
3. `assertSyntheticDatasetLabeled` enforces that synthetic datasets cannot be marked as authoritative observational records (`isAuthoritativeObservation` must be `false`) and must include a synthetic disclaimer.
