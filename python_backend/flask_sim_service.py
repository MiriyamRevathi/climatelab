"""
ClimateLab Companion Flask Scientific Simulation Microservice (Zero Database)
Run locally via: python python_backend/flask_sim_service.py
"""

from flask import Flask, jsonify, request
from climate_engine import (
    ENGINE_VERSION,
    calculate_carbon_footprint_tons,
    calculate_radiative_forcing,
    compute_linear_regression,
    run_two_box_ebm,
    validate_radiative_forcing_inputs,
)

app = Flask(__name__)


@app.get("/sim/health")
def health():
    return jsonify({"status": "ok", "service": "climatelab-flask-sim", "version": ENGINE_VERSION, "database": "none"})


@app.get("/sim/version")
def version():
    return jsonify({"service": "climatelab-flask-sim", "engine_version": ENGINE_VERSION})


@app.post("/sim/greenhouse")
def simulate_greenhouse():
    payload = request.get_json(silent=True)
    if payload is None:
        payload = {}
    if not isinstance(payload, dict):
        return jsonify({"error": "JSON object body required", "code": "INVALID_SCHEMA"}), 400
    try:
        co2_ppm = float(payload.get("co2_ppm", 560.0))
        ch4_ppb = float(payload.get("ch4_ppb", 1950.0))
        n2o_ppb = float(payload.get("n2o_ppb", 345.0))
        aerosol_wm2 = float(payload.get("aerosol_wm2", -0.4))
        albedo_delta = float(payload.get("albedo_delta", 0.0))
        ecs_celsius = float(payload.get("ecs_celsius", 3.0))
    except (TypeError, ValueError) as exc:
        return jsonify({"error": str(exc), "code": "INVALID_NUMERIC_FIELD"}), 400
    errors = validate_radiative_forcing_inputs(co2_ppm, ch4_ppb, n2o_ppb, ecs_celsius)
    if errors:
        return jsonify({"error": "; ".join(errors), "code": "OUT_OF_BOUNDS"}), 400
    forcing = calculate_radiative_forcing(
        co2_ppm=co2_ppm,
        ch4_ppb=ch4_ppb,
        n2o_ppb=n2o_ppb,
        aerosol_wm2=aerosol_wm2,
        albedo_delta=albedo_delta,
        ecs_celsius=ecs_celsius,
    )
    series = run_two_box_ebm(
        target_forcing_wm2=forcing["total_wm2"],
        ecs_celsius=float(payload.get("ecs_celsius", 3.0)),
        horizon_years=int(payload.get("horizon_years", 75)),
    )
    return jsonify({"forcing": forcing, "series": series})


@app.post("/sim/carbon")
def simulate_carbon():
    payload = request.get_json(silent=True) or {}
    report = calculate_carbon_footprint_tons(
        electricity_kwh_month=float(payload.get("electricity_kwh_month", 620.0)),
        grid_kg_per_kwh=float(payload.get("grid_kg_per_kwh", 0.42)),
        gas_therms_month=float(payload.get("gas_therms_month", 45.0)),
        car_km_year=float(payload.get("car_km_year", 14500.0)),
        solar_offset_pct=float(payload.get("solar_offset_pct", 25.0)),
    )
    return jsonify(report)


@app.post("/sim/regression")
def simulate_regression():
    payload = request.get_json(silent=True) or {}
    xs = [float(x) for x in payload.get("xs", [])]
    ys = [float(y) for y in payload.get("ys", [])]
    return jsonify(compute_linear_regression(xs, ys))


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5050, debug=False)
