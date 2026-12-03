# Reproducible Calculation Environment

ClimateLab captures deterministic input and physical-constant fingerprints (`CalculationEnvironmentFingerprint`) for reproducible offline simulation runs.

## Canonical Serialization & Hashing

- `stableSerialize(value)` produces deterministic JSON with lexicographically sorted object keys so key ordering never alters hashes.
- `computeDeterministicHash(value)` computes an 8-hex-character FNV-1a digest (`fnv1a32`) without platform-specific crypto dependencies, ensuring identical fingerprints across browser and Node.js runtimes.
- `runWithReproducibilityEnvelope(modelId, input, fn)` binds `CLIMATE_MODEL_VERSION`, `inputHash`, and `constantsHash` (`PHYSICAL_CONSTANTS`) directly to the computed output.
