"""
Meridian Underwrite — Flask API Deployment
Run: python flask_app.py
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from flask import Flask, jsonify, request

BASE_DIR = Path(__file__).resolve().parent
ARTIFACTS_DIR = BASE_DIR / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "loan_approval_pipeline.joblib"
METRICS_PATH = ARTIFACTS_DIR / "model_metrics.json"

app = Flask(__name__)


def load_model():
    if not MODEL_PATH.exists():
        raise FileNotFoundError("Run `python train_pipeline.py` first to create loan_approval_pipeline.joblib")
    return joblib.load(MODEL_PATH)


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "model_ready": MODEL_PATH.exists()})


@app.get("/api/metrics")
def get_metrics():
    if not METRICS_PATH.exists():
        return jsonify({"error": "Metrics not found. Run train_pipeline.py first."}), 404
    return jsonify(json.loads(METRICS_PATH.read_text()))


@app.post("/api/predict")
def predict():
    payload = request.get_json(force=True)
    applicant_income = float(payload.get("ApplicantIncome", 0))
    coapplicant_income = float(payload.get("CoapplicantIncome", 0))
    loan_amount = float(payload.get("LoanAmount", 100000))
    loan_term = float(payload.get("Loan_Amount_Term", 360))

    total_income = applicant_income + coapplicant_income
    monthly_rate = 0.0675 / 12.0
    factor = (1 + monthly_rate) ** max(loan_term, 12.0)
    estimated_emi = loan_amount * (monthly_rate * factor) / (factor - 1)
    emi_ratio = estimated_emi / max(total_income, 1.0)

    row = pd.DataFrame([{
        "Gender": payload.get("Gender", "Male"),
        "Married": payload.get("Married", "Yes"),
        "Dependents": str(payload.get("Dependents", "0")),
        "Education": payload.get("Education", "Graduate"),
        "Self_Employed": payload.get("Self_Employed", "No"),
        "Property_Area": payload.get("Property_Area", "Semiurban"),
        "ApplicantIncome": applicant_income,
        "CoapplicantIncome": coapplicant_income,
        "LoanAmount": loan_amount,
        "Loan_Amount_Term": loan_term,
        "Credit_History": float(payload.get("Credit_History", 1.0)),
        "TotalIncome": total_income,
        "TotalIncome_Log": float(np.log1p(total_income)),
        "LoanAmount_Log": float(np.log1p(loan_amount)),
        "Estimated_EMI": float(estimated_emi),
        "EMI_to_Income_Ratio": float(emi_ratio),
        "Balance_Income": float(total_income - estimated_emi),
    }])

    pipeline = load_model()
    probs = pipeline.predict_proba(row)[0]
    approval_prob = round(float(probs[1]) * 100, 2)

    return jsonify({
        "approval_probability": approval_prob,
        "rejection_probability": round(100.0 - approval_prob, 2),
        "decision": "Approved" if approval_prob >= 65 else ("Manual Review" if approval_prob >= 45 else "Rejected"),
        "estimated_emi": round(estimated_emi, 2),
        "emi_to_income_ratio": round(emi_ratio, 4),
    })


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
