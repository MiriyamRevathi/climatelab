"""Pytest verification suite for ClimateLab mathematical models."""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from climate_engine import (
    calculate_carbon_footprint_tons,
    calculate_radiative_forcing,
    compute_linear_regression,
    compute_mean_ci_95,
    compute_moving_average,
    detect_anomalies,
    methane_n2o_overlap,
    check_two_box_energy_balance,
    check_two_box_timestep_stability,
    run_climate_sensitivity_envelope,
    run_benchmark_forcing_suite,
    run_two_box_ebm,
    validate_radiative_forcing_inputs,
    verify_bern_carbon_mass_balance,
    validate_forcing_components,
)


def test_doubled_co2_radiative_forcing():
    # Doubling CO2 from 280 ppm to 560 ppm must yield ~3.708 W/m^2 (5.35 * ln(2))
    res = calculate_radiative_forcing(
        co2_ppm=560.0, ch4_ppb=722.0, n2o_ppb=270.0, aerosol_wm2=0.0, albedo_delta=0.0, ecs_celsius=3.0
    )
    assert math.isclose(res["co2_wm2"], 5.35 * math.log(2.0), rel_tol=1e-3)
    assert math.isclose(res["equilibrium_warming_c"], 3.0, abs_tol=0.05)


def test_preindustrial_and_4x_co2_radiative_forcing():
    zero = calculate_radiative_forcing(
        co2_ppm=280.0, ch4_ppb=722.0, n2o_ppb=270.0, aerosol_wm2=0.0, albedo_delta=0.0, ecs_celsius=3.0
    )
    assert zero["total_wm2"] == 0.0
    assert zero["equilibrium_warming_c"] == 0.0

    quad = calculate_radiative_forcing(
        co2_ppm=1120.0, ch4_ppb=722.0, n2o_ppb=270.0, aerosol_wm2=0.0, albedo_delta=0.0, ecs_celsius=3.0
    )
    doubled = calculate_radiative_forcing(
        co2_ppm=560.0, ch4_ppb=722.0, n2o_ppb=270.0, aerosol_wm2=0.0, albedo_delta=0.0, ecs_celsius=3.0
    )
    assert math.isclose(quad["co2_wm2"], 2.0 * doubled["co2_wm2"], abs_tol=1e-3)


def test_albedo_and_methane_forcing_signs():
    bright = calculate_radiative_forcing(
        co2_ppm=420.0, ch4_ppb=1900.0, n2o_ppb=336.0, aerosol_wm2=0.0, albedo_delta=0.01, ecs_celsius=3.0
    )
    assert bright["albedo_wm2"] < 0.0
    high_ch4 = calculate_radiative_forcing(
        co2_ppm=420.0, ch4_ppb=2600.0, n2o_ppb=336.0, aerosol_wm2=0.0, albedo_delta=0.0, ecs_celsius=3.0
    )
    low_ch4 = calculate_radiative_forcing(
        co2_ppm=420.0, ch4_ppb=1200.0, n2o_ppb=336.0, aerosol_wm2=0.0, albedo_delta=0.0, ecs_celsius=3.0
    )
    assert high_ch4["ch4_wm2"] > low_ch4["ch4_wm2"]


def test_forcing_components_additivity_and_overlap():
    breakdown = calculate_radiative_forcing(450.0, 1950.0, 340.0, -0.45, -0.002, 3.2)
    check = validate_forcing_components(breakdown)
    assert check["valid"] is True
    assert methane_n2o_overlap(2200.0, 350.0) > methane_n2o_overlap(722.0, 270.0)


def test_two_box_ebm_monotonic_warming():
    series = run_two_box_ebm(target_forcing_wm2=5.5, ecs_celsius=3.0, horizon_years=50)
    assert len(series) == 51
    assert series[-1]["surface_temp_c"] > series[0]["surface_temp_c"]
    assert series[-1]["deep_ocean_temp_c"] > series[0]["deep_ocean_temp_c"]
    assert series[-1]["surface_temp_c"] > series[-1]["deep_ocean_temp_c"]


def test_linear_regression_exact_line():
    xs = [1900.0, 1910.0, 1920.0, 1930.0, 1940.0]
    ys = [0.0, 0.2, 0.4, 0.6, 0.8]
    reg = compute_linear_regression(xs, ys)
    assert math.isclose(reg["trend_per_decade"], 0.2, abs_tol=1e-4)
    assert math.isclose(reg["r_squared"], 1.0, abs_tol=1e-4)


def test_carbon_calculator_solar_offset():
    base = calculate_carbon_footprint_tons(500.0, 0.5, 40.0, 10000.0, solar_offset_pct=0.0)
    offset = calculate_carbon_footprint_tons(500.0, 0.5, 40.0, 10000.0, solar_offset_pct=100.0)
    assert offset["net_tons"] < base["net_tons"]
    assert math.isclose(base["gross_tons"] - offset["net_tons"], 3.0, abs_tol=0.01)


def test_two_box_ebm_energy_conservation():
    series = run_two_box_ebm(target_forcing_wm2=4.5, ecs_celsius=3.0, horizon_years=60)
    res = check_two_box_energy_balance(series, ecs_celsius=3.0)
    assert res["conserved"] is True
    assert res["surface_above_deep"] is True


def test_climate_sensitivity_envelope_monotonic():
    env = run_climate_sensitivity_envelope(target_forcing_wm2=5.0, ecs_values=(1.5, 3.0, 4.5), horizon_years=75)
    assert env["monotonic_with_ecs"] is True
    assert env["spread_c"] > 0.5


def test_bern_carbon_mass_balance():
    res = verify_bern_carbon_mass_balance(annual_emissions_gtco2=38.0, years=50)
    assert res["fractions_valid"] is True
    assert res["mass_conserved"] is True
    assert 0.0 < float(res["airborne_fraction"]) < 1.0


def test_two_box_timestep_convergence():
    res = check_two_box_timestep_stability(target_forcing_wm2=5.0, ecs_celsius=3.0, horizon_years=50)
    assert res["converged"] is True


def test_regression_and_moving_average_edge_cases():
    assert compute_linear_regression([], [])["slope"] == 0.0
    assert compute_linear_regression([2000.0, 2000.0], [1.0, 2.0])["slope"] == 0.0
    assert compute_moving_average([1.0, 2.0, 3.0, 4.0], 3) == [None, None, 2.0, 3.0]
    assert compute_moving_average([1.0, 2.0], 5) == [None, None]


def test_anomaly_detection_thresholds():
    assert detect_anomalies([2.0, 2.0, 2.0, 2.0], 1.5) == []
    flagged = detect_anomalies([0.0, 0.1, -0.1, 0.05, -0.05, 0.02, 0.01, -0.02, 4.5], 1.8)
    assert len(flagged) == 1
    assert flagged[0]["index"] == 8


def test_mean_confidence_interval_95():
    ci = compute_mean_ci_95([1.0, 1.2, 0.8, 1.1, 0.9, 1.05, 0.95])
    assert ci["n"] == 7
    assert ci["low"] < ci["estimate"] < ci["high"]


def test_benchmark_forcing_suite_ordering():
    suite = run_benchmark_forcing_suite()
    assert suite["ordered"] is True

import json


def test_shared_parity_fixtures_in_python():
    fixtures_path = Path(__file__).resolve().parents[2] / "docs" / "science" / "PARITY_FIXTURES.json"
    data = json.loads(fixtures_path.read_text(encoding="utf-8"))
    for case in data["radiative_forcing_cases"]:
        res = calculate_radiative_forcing(
            co2_ppm=case["co2Ppm"],
            ch4_ppb=case["ch4Ppb"],
            n2o_ppb=case["n2oPpb"],
            aerosol_wm2=case["aerosolWm2"],
            albedo_delta=case["albedoDelta"],
            ecs_celsius=case["ecsCelsius"],
        )
        assert math.isfinite(res["total_wm2"])


def test_python_model_input_validation_edge_cases():
    assert validate_radiative_forcing_inputs(560.0, 1925.0, 336.0, 3.0) == []
    errs = validate_radiative_forcing_inputs(float("nan"), 100.0, 336.0, 0.2)
    assert len(errs) == 3


def test_flask_service_request_validation_contract():
    from flask_sim_service import app

    client = app.test_client()
    ok_resp = client.post("/sim/greenhouse", json={"co2_ppm": 560.0, "ecs_celsius": 3.0})
    assert ok_resp.status_code == 200
    bad_resp = client.post("/sim/greenhouse", json={"co2_ppm": 10.0, "ecs_celsius": 3.0})
    assert bad_resp.status_code == 400
    assert bad_resp.get_json()["code"] == "OUT_OF_BOUNDS"


def test_flask_health_and_version_endpoints():
    from flask_sim_service import app

    client = app.test_client()
    h = client.get("/sim/health")
    v = client.get("/sim/version")
    assert h.status_code == 200
    assert h.get_json()["database"] == "none"
    assert v.status_code == 200
    assert v.get_json()["engine_version"] == "1.1.0-edu"


def test_property_monotonicity_across_parameter_grid():
    for co2 in (320.0, 420.0, 560.0, 750.0, 950.0):
        low_ecs = run_two_box_ebm(calculate_radiative_forcing(co2)["total_wm2"], ecs_celsius=1.8, horizon_years=40)
        high_ecs = run_two_box_ebm(calculate_radiative_forcing(co2)["total_wm2"], ecs_celsius=4.2, horizon_years=40)
        assert high_ecs[-1]["surface_temp_c"] > low_ecs[-1]["surface_temp_c"]
