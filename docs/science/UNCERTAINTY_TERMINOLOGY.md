# Scientific Uncertainty Terminology Guide

ClimateLab adopts standardized uncertainty reporting (`UNCERTAINTY_TERMINOLOGY_GUIDE`, `classifyConfidenceLikelihood`, and `buildUncertaintyInterval` in `src/engine/climateModels.ts`) aligned with standard calibrated likelihood language.

## Likelihood Scale

| Term | Label | Probability Range |
| --- | --- | --- |
| `virtually_certain` | Virtually Certain | `99% - 100%` |
| `very_likely` | Very Likely | `90% - 100%` |
| `likely` | Likely | `66% - 100%` |
| `about_as_likely_as_not` | About as Likely as Not | `33% - 66%` |
| `unlikely` | Unlikely | `0% - 33%` |
| `very_unlikely` | Very Unlikely | `0% - 10%` |

## Interval Invariants

- Every `UncertaintyInterval` enforces `low <= central <= high` with finite values and explicit physical units.
- Educational sensitivity bounds (e.g., ECS `1.5..4.5 degC` bounds) must always be presented alongside the parameter assumption and method (`parameter_sweep`, `ecs_bound`, `analytical_ci`).
