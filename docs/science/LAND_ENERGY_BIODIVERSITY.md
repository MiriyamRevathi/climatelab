# Land, Renewable Energy, and Biodiversity Models

- **Forest Cohorts (`runDeforestationSimulation`)**: Chapman-Richards growth curve with biome-specific biomass and soil carbon pools (`BIOME_CARBON_PROVENANCE_METADATA`).
- **Renewable Dispatch (`runRenewableSimulation`)**: Capacity-factor dispatch (`GW * 8760 * CF / 1000`), battery integration ceiling, and learning-curve LCOE (`RENEWABLE_LCOE_ASSUMPTIONS`).
- **Biodiversity (`runBiodiversityModel`)**: Species-Area Relationship `(A/A0)^z` combined with illustrative thermal and ocean-pH suitability penalties across 6 biomes.
