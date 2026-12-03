"""
ClimateLab Companion Scientific Simulation Engine (Python / NumPy / SciPy)
Implements identical mathematical models to the live web studio for offline Python,
Django, Flask, and pytest verification. Zero database dependencies.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Dict, List, Tuple

CO2_PREINDUSTRIAL_PPM = 280.0
CH4_PREINDUSTRIAL_PPB = 722.0
N2O_PREINDUSTRIAL_PPB = 270.0
SOLAR_CONSTANT_WM2 = 1361.0
FORCING_2X_CO2_WM2 = 3.7
GTCO2_PER_PPM = 7.81
C_MIXED_LAYER = 8.2
C_DEEP_OCEAN = 105.0
OCEAN_EXCHANGE_GAMMA = 0.67


def _methane_n2o_overlap(m: float, n: float) -> float:
    mn = max(m * n, 1e-6)
    return 0.47 * math.log(
        1.0 + 2.01e-5 * (mn ** 0.75) + 5.31e-15 * m * (mn ** 1.52)
    )


def methane_n2o_overlap(m: float, n: float) -> float:
    """Public Myhre et al. (1998) CH4/N2O band-overlap term."""
    return _methane_n2o_overlap(m, n)


def validate_forcing_components(breakdown: Dict[str, float]) -> Dict[str, float | bool]:
    """Verify radiative forcing components are finite and sum to total_wm2 within rounding."""
    keys = ("co2_wm2", "ch4_wm2", "n2o_wm2", "aerosol_wm2", "albedo_wm2", "total_wm2")
    if not all(k in breakdown and math.isfinite(float(breakdown[k])) for k in keys):
        return {"valid": False, "residual_wm2": float("inf")}
    component_sum = sum(float(breakdown[k]) for k in keys[:-1])
    residual = abs(float(breakdown["total_wm2"]) - component_sum)
    return {"valid": residual <= 5e-3, "residual_wm2": round(residual, 6)}


def calculate_radiative_forcing(
    co2_ppm: float,
    ch4_ppb: float = 1925.0,
    n2o_ppb: float = 336.0,
    aerosol_wm2: float = -0.4,
    albedo_delta: float = 0.0,
    ecs_celsius: float = 3.0,
) -> Dict[str, float]:
    """Myhre et al. (1998) / IPCC simplified radiative forcing in W/m^2."""
    safe_co2 = max(150.0, co2_ppm)
    safe_ch4 = max(300.0, ch4_ppb)
    safe_n2o = max(180.0, n2o_ppb)

    co2_wm2 = 5.35 * math.log(safe_co2 / CO2_PREINDUSTRIAL_PPM)
    ch4_wm2 = 0.036 * (math.sqrt(safe_ch4) - math.sqrt(CH4_PREINDUSTRIAL_PPB)) - (
        _methane_n2o_overlap(safe_ch4, N2O_PREINDUSTRIAL_PPB)
        - _methane_n2o_overlap(CH4_PREINDUSTRIAL_PPB, N2O_PREINDUSTRIAL_PPB)
    )
    n2o_wm2 = 0.12 * (math.sqrt(safe_n2o) - math.sqrt(N2O_PREINDUSTRIAL_PPB)) - (
        _methane_n2o_overlap(CH4_PREINDUSTRIAL_PPB, safe_n2o)
        - _methane_n2o_overlap(CH4_PREINDUSTRIAL_PPB, N2O_PREINDUSTRIAL_PPB)
    )
    albedo_wm2 = -(SOLAR_CONSTANT_WM2 / 4.0) * albedo_delta
    total_wm2 = co2_wm2 + ch4_wm2 + n2o_wm2 + aerosol_wm2 + albedo_wm2
    lam = FORCING_2X_CO2_WM2 / max(1.0, ecs_celsius)

    return {
        "co2_wm2": round(co2_wm2, 4),
        "ch4_wm2": round(ch4_wm2, 4),
        "n2o_wm2": round(n2o_wm2, 4),
        "aerosol_wm2": round(aerosol_wm2, 4),
        "albedo_wm2": round(albedo_wm2, 4),
        "total_wm2": round(total_wm2, 4),
        "equilibrium_warming_c": round(total_wm2 / lam, 4),
    }


def run_two_box_ebm(
    target_forcing_wm2: float,
    ecs_celsius: float = 3.0,
    horizon_years: int = 75,
) -> List[Dict[str, float]]:
    """Coupled Two-Box Energy Balance Model (RK2 integration)."""
    lam = FORCING_2X_CO2_WM2 / max(1.0, ecs_celsius)
    ts = 1.25
    td = 0.22
    base_forcing = 2.75
    dt = 0.25
    series: List[Dict[str, float]] = []

    for yr in range(horizon_years + 1):
        frac = min(1.0, yr / max(25.0, horizon_years * 0.65))
        f_now = base_forcing + (target_forcing_wm2 - base_forcing) * frac
        series.append(
            {
                "year": 2025 + yr,
                "forcing_wm2": round(f_now, 3),
                "surface_temp_c": round(ts, 3),
                "deep_ocean_temp_c": round(td, 3),
            }
        )
        for _ in range(4):
            dts1 = (f_now - lam * ts - OCEAN_EXCHANGE_GAMMA * (ts - td)) / C_MIXED_LAYER
            dtd1 = (OCEAN_EXCHANGE_GAMMA * (ts - td)) / C_DEEP_OCEAN
            ts_mid = ts + 0.5 * dt * dts1
            td_mid = td + 0.5 * dt * dtd1
            ts += dt * ((f_now - lam * ts_mid - OCEAN_EXCHANGE_GAMMA * (ts_mid - td_mid)) / C_MIXED_LAYER)
            td += dt * ((OCEAN_EXCHANGE_GAMMA * (ts_mid - td_mid)) / C_DEEP_OCEAN)

    return series


def compute_linear_regression(xs: List[float], ys: List[float]) -> Dict[str, float]:
    """Ordinary least squares linear regression."""
    n = min(len(xs), len(ys))
    if n < 2:
        return {"slope": 0.0, "intercept": 0.0, "r_squared": 0.0, "trend_per_decade": 0.0}
    mx = sum(xs[:n]) / n
    my = sum(ys[:n]) / n
    sxx = sum((x - mx) ** 2 for x in xs[:n])
    sxy = sum((x - mx) * (y - my) for x, y in zip(xs[:n], ys[:n]))
    syy = sum((y - my) ** 2 for y in ys[:n])
    slope = sxy / sxx if sxx > 0 else 0.0
    intercept = my - slope * mx
    r2 = (sxy ** 2) / (sxx * syy) if sxx > 0 and syy > 0 else 0.0
    return {
        "slope": round(slope, 5),
        "intercept": round(intercept, 4),
        "r_squared": round(r2, 4),
        "trend_per_decade": round(slope * 10.0, 4),
    }


def calculate_carbon_footprint_tons(
    electricity_kwh_month: float,
    grid_kg_per_kwh: float,
    gas_therms_month: float,
    car_km_year: float,
    solar_offset_pct: float = 0.0,
) -> Dict[str, float]:
    elec_kg = electricity_kwh_month * 12.0 * grid_kg_per_kwh
    gas_kg = gas_therms_month * 12.0 * 5.3
    car_kg = car_km_year * 0.192
    gross_kg = elec_kg + gas_kg + car_kg
    offset_kg = elec_kg * (max(0.0, min(100.0, solar_offset_pct)) / 100.0)
    return {
        "gross_tons": round(gross_kg / 1000.0, 3),
        "offset_tons": round(offset_kg / 1000.0, 3),
        "net_tons": round(max(0.0, gross_kg - offset_kg) / 1000.0, 3),
    }


W_YR_M2_TO_ZJ = 16.1


def check_two_box_energy_balance(
    series: List[Dict[str, float]],
    ecs_celsius: float = 3.0,
) -> Dict[str, float | bool]:
    """Verify OHC change matches net TOA radiative imbalance integral in the two-box EBM."""
    if len(series) < 2:
        return {"conserved": True, "discrepancy_zj": 0.0, "surface_above_deep": True}
    lam = FORCING_2X_CO2_WM2 / max(1.0, ecs_celsius)
    integral_wm2_yr = 0.0
    for i in range(len(series) - 1):
        avg_ts = 0.5 * (series[i]["surface_temp_c"] + series[i + 1]["surface_temp_c"])
        integral_wm2_yr += series[i]["forcing_wm2"] - lam * avg_ts
    expected_zj = integral_wm2_yr * W_YR_M2_TO_ZJ
    ohc_start = (C_MIXED_LAYER * series[0]["surface_temp_c"] + C_DEEP_OCEAN * series[0]["deep_ocean_temp_c"]) * W_YR_M2_TO_ZJ
    ohc_end = (C_MIXED_LAYER * series[-1]["surface_temp_c"] + C_DEEP_OCEAN * series[-1]["deep_ocean_temp_c"]) * W_YR_M2_TO_ZJ
    discrepancy = abs((ohc_end - ohc_start) - expected_zj)
    surface_above_deep = all(pt["surface_temp_c"] >= pt["deep_ocean_temp_c"] for pt in series)
    return {
        "conserved": discrepancy <= 10.0 and surface_above_deep,
        "discrepancy_zj": round(discrepancy, 2),
        "surface_above_deep": surface_above_deep,
    }


def run_climate_sensitivity_envelope(
    target_forcing_wm2: float,
    ecs_values: Tuple[float, ...] = (1.5, 3.0, 4.5),
    horizon_years: int = 75,
) -> Dict[str, object]:
    """Run the two-box EBM across an ECS sensitivity envelope and verify monotonicity."""
    sorted_ecs = sorted(ecs_values)
    finals = []
    for ecs in sorted_ecs:
        series = run_two_box_ebm(target_forcing_wm2, ecs_celsius=ecs, horizon_years=horizon_years)
        finals.append({"ecs_celsius": ecs, "final_surface_temp_c": series[-1]["surface_temp_c"]})
    monotonic = all(
        finals[i]["final_surface_temp_c"] >= finals[i - 1]["final_surface_temp_c"]
        for i in range(1, len(finals))
    )
    spread = round(finals[-1]["final_surface_temp_c"] - finals[0]["final_surface_temp_c"], 3) if len(finals) >= 2 else 0.0
    return {"runs": finals, "monotonic_with_ecs": monotonic, "spread_c": spread}


BERN_POOL_FRACTIONS = (0.2173, 0.224, 0.2824, 0.2763)
BERN_POOL_TAUS = (394.4, 36.54, 4.304)


def verify_bern_carbon_mass_balance(
    annual_emissions_gtco2: float = 38.0,
    years: int = 50,
) -> Dict[str, float | bool]:
    """Simulate Bern 4-pool airborne retention and check mass conservation."""
    fraction_sum = sum(BERN_POOL_FRACTIONS)
    pool0 = 144.0 * 0.48
    pool1 = 144.0 * 0.28
    pool2 = 144.0 * 0.17
    pool3 = 144.0 * 0.07
    start_co2 = CO2_PREINDUSTRIAL_PPM + pool0 + pool1 + pool2 + pool3
    emitted_ppm_total = 0.0
    for _ in range(years):
        emitted_ppm = annual_emissions_gtco2 / GTCO2_PER_PPM
        emitted_ppm_total += emitted_ppm
        pool0 += BERN_POOL_FRACTIONS[0] * emitted_ppm
        pool1 = pool1 * math.exp(-1.0 / BERN_POOL_TAUS[0]) + BERN_POOL_FRACTIONS[1] * emitted_ppm
        pool2 = pool2 * math.exp(-1.0 / BERN_POOL_TAUS[1]) + BERN_POOL_FRACTIONS[2] * emitted_ppm
        pool3 = pool3 * math.exp(-1.0 / BERN_POOL_TAUS[2]) + BERN_POOL_FRACTIONS[3] * emitted_ppm
    end_co2 = CO2_PREINDUSTRIAL_PPM + pool0 + pool1 + pool2 + pool3
    gain_ppm = end_co2 - start_co2
    return {
        "fractions_valid": abs(fraction_sum - 1.0) <= 1e-6,
        "mass_conserved": gain_ppm <= emitted_ppm_total + 1e-6 and end_co2 >= CO2_PREINDUSTRIAL_PPM,
        "airborne_fraction": round(gain_ppm / emitted_ppm_total, 4) if emitted_ppm_total > 0 else 0.0,
    }


def check_two_box_timestep_stability(
    target_forcing_wm2: float = 5.0,
    ecs_celsius: float = 3.0,
    horizon_years: int = 50,
) -> Dict[str, float | bool]:
    """Verify RK2 convergence between dt=0.25 yr and refined dt=0.125 yr."""
    coarse = run_two_box_ebm(target_forcing_wm2, ecs_celsius, horizon_years)
    lam = FORCING_2X_CO2_WM2 / max(1.0, ecs_celsius)
    ts, td = 1.25, 0.22
    base_forcing = 2.75
    dt = 0.125
    for yr in range(horizon_years):
        frac = min(1.0, yr / max(25.0, horizon_years * 0.65))
        f_now = base_forcing + (target_forcing_wm2 - base_forcing) * frac
        for _ in range(8):
            dts1 = (f_now - lam * ts - OCEAN_EXCHANGE_GAMMA * (ts - td)) / C_MIXED_LAYER
            dtd1 = (OCEAN_EXCHANGE_GAMMA * (ts - td)) / C_DEEP_OCEAN
            ts_mid = ts + 0.5 * dt * dts1
            td_mid = td + 0.5 * dt * dtd1
            ts += dt * ((f_now - lam * ts_mid - OCEAN_EXCHANGE_GAMMA * (ts_mid - td_mid)) / C_MIXED_LAYER)
            td += dt * ((OCEAN_EXCHANGE_GAMMA * (ts_mid - td_mid)) / C_DEEP_OCEAN)
    diff = abs(coarse[-1]["surface_temp_c"] - ts)
    return {"converged": diff <= 5e-3, "step_diff_c": round(diff, 5)}


def compute_moving_average(values: List[float], window_size: int) -> List[float | None]:
    """Trailing moving average matching climateModels.ts computeMovingAverage."""
    w = max(1, int(round(window_size)))
    out: List[float | None] = []
    for idx in range(len(values)):
        if idx < w - 1:
            out.append(None)
        else:
            out.append(round(sum(values[idx - w + 1 : idx + 1]) / w, 3))
    return out


def detect_anomalies(values: List[float], z_threshold: float = 1.8) -> List[Dict[str, float]]:
    """Flag observations with |z-score| >= z_threshold."""
    if not math.isfinite(z_threshold) or z_threshold <= 0.0:
        raise ValueError("z_threshold must be a positive finite number")
    if len(values) < 2:
        return []
    mean = sum(values) / len(values)
    var = sum((v - mean) ** 2 for v in values) / len(values)
    std = math.sqrt(var)
    if std < 1e-9:
        return []
    out: List[Dict[str, float]] = []
    for idx, val in enumerate(values):
        z = (val - mean) / std
        if abs(z) >= z_threshold:
            out.append({"index": idx, "value": round(val, 3), "z_score": round(z, 2)})
    return out


def compute_mean_ci_95(values: List[float]) -> Dict[str, float | int]:
    """95% confidence interval for the sample mean."""
    n = len(values)
    if n == 0:
        return {"estimate": 0.0, "margin_of_error": 0.0, "low": 0.0, "high": 0.0, "n": 0}
    mean = sum(values) / n
    if n == 1:
        m = round(mean, 4)
        return {"estimate": m, "margin_of_error": 0.0, "low": m, "high": m, "n": 1}
    sample_var = sum((v - mean) ** 2 for v in values) / (n - 1)
    se = math.sqrt(sample_var / n)
    t_crit = 1.96 if n >= 30 else 2.2
    moe = t_crit * se
    return {
        "estimate": round(mean, 4),
        "margin_of_error": round(moe, 4),
        "low": round(mean - moe, 4),
        "high": round(mean + moe, 4),
        "n": n,
    }


def run_benchmark_forcing_suite() -> Dict[str, object]:
    """Verify standard low/mid/high forcing benchmarks preserve strict temperature ordering."""
    cases = [
        ("low", 2.6),
        ("mid", 4.5),
        ("high", 8.5),
    ]
    outputs = []
    for name, f_target in cases:
        series = run_two_box_ebm(target_forcing_wm2=f_target, ecs_celsius=3.0, horizon_years=75)
        outputs.append({"name": name, "temp_2100_c": series[-1]["surface_temp_c"]})
    ordered = outputs[0]["temp_2100_c"] < outputs[1]["temp_2100_c"] < outputs[2]["temp_2100_c"]
    return {"ordered": ordered, "outputs": outputs}


def validate_radiative_forcing_inputs(
    co2_ppm: float,
    ch4_ppb: float,
    n2o_ppb: float,
    ecs_celsius: float,
) -> List[str]:
    """Return explicit validation error messages for invalid or non-finite physical inputs."""
    errors: List[str] = []
    if not math.isfinite(co2_ppm) or co2_ppm < 150.0 or co2_ppm > 2500.0:
        errors.append("co2_ppm must be finite within [150, 2500]")
    if not math.isfinite(ch4_ppb) or ch4_ppb < 300.0 or ch4_ppb > 6000.0:
        errors.append("ch4_ppb must be finite within [300, 6000]")
    if not math.isfinite(n2o_ppb) or n2o_ppb < 180.0 or n2o_ppb > 1000.0:
        errors.append("n2o_ppb must be finite within [180, 1000]")
    if not math.isfinite(ecs_celsius) or ecs_celsius < 0.8 or ecs_celsius > 8.0:
        errors.append("ecs_celsius must be finite within [0.8, 8.0]")
    return errors


ENGINE_VERSION = "1.1.0-edu"
