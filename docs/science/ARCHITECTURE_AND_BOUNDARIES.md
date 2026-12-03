# Scientific Architecture and Model Boundaries

ClimateLab enforces strict separation between scientific simulation logic, synthetic/imported datasets, presentation components, and zero-database local file storage.

## Architectural Layers

1. **TypeScript Simulation Engine (`src/engine/climateModels.ts`)** — Authoritative frontend physical equations, unit conversions, bounds validation, assumptions, and reproducibility envelopes.
2. **Python Companion Engine (`python_backend/climate_engine.py`)** — Parity verification engine and optional Flask API (`python_backend/flask_sim_service.py`).
3. **Synthetic & Imported Data Layer (`src/data/educationalDatasets.ts`, `data/datasets/*.csv`)** — Explicitly separates synthetic educational baselines from user-imported CSV files.
4. **Local File Storage (`server.ts`, `data/projects/*.json`)** — Zero-database atomic JSON storage with automatic `.bak.json` recovery snapshots.
5. **React Laboratory Modules (`src/modules/*.tsx`)** — Pure visualization and parameter editing; zero duplicated scientific equations.

## Phase 1 Documentation Index

- [Model Governance](MODEL_GOVERNANCE.md)
- [Units and Dimensions](UNITS_AND_DIMENSIONS.md)
- [Input Validation](INPUT_VALIDATION.md)
- [Reference Fixtures](REFERENCE_FIXTURES.md)
- [Precision and Tolerances](PRECISION_AND_TOLERANCES.md)
- [Model Assumptions](MODEL_ASSUMPTIONS.md)
- [Synthetic Dataset Provenance](SYNTHETIC_DATASET_PROVENANCE.md)
- [Uncertainty Terminology](UNCERTAINTY_TERMINOLOGY.md)
- [Reproducible Environment](REPRODUCIBLE_ENVIRONMENT.md)
