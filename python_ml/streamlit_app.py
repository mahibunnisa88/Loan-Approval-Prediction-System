"""
Meridian Underwrite — Streamlit Deployment App
Run: streamlit run streamlit_app.py
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import streamlit as st

BASE_DIR = Path(__file__).resolve().parent
ARTIFACTS_DIR = BASE_DIR / "artifacts"
MODEL_PATH = ARTIFACTS_DIR / "loan_approval_pipeline.joblib"
METRICS_PATH = ARTIFACTS_DIR / "model_metrics.json"

st.set_page_config(
    page_title="Meridian Underwrite — Python ML Portal",
    layout="wide",
)

st.title("Meridian Underwrite — Bank Loan Approval System (Python / Scikit-learn)")
st.caption("Powered by Pandas, Scikit-learn Random Forest Pipeline, and joblib")

if not MODEL_PATH.exists():
    st.warning("Model artifact not found. Run `python train_pipeline.py` first to train and save the pipeline.")
    st.stop()

pipeline = joblib.load(MODEL_PATH)
metrics = json.loads(METRICS_PATH.read_text()) if METRICS_PATH.exists() else {}

tab_predict, tab_eval = st.tabs(["Check Eligibility (11 Fields)", "Model Comparison & Evaluation"])

with tab_predict:
    col_form, col_report = st.columns([1.2, 1])

    with col_form:
        st.subheader("Applicant & Loan Intake")
        c1, c2 = st.columns(2)
        gender = c1.selectbox("1. Gender", ["Female", "Male", "Non-Binary"])
        married = c2.selectbox("2. Married", ["Yes", "No"])
        dependents = c1.selectbox("3. Dependents", ["0", "1", "2", "3+"])
        education = c2.selectbox("4. Education", ["Graduate", "Not Graduate"])
        self_employed = c1.selectbox("5. Self Employed", ["No", "Yes"])
        property_area = c2.selectbox("6. Property Area", ["Semiurban", "Urban", "Rural"])
        applicant_income = c1.number_input("7. Applicant Monthly Income ($)", min_value=0, value=8200, step=200)
        coapplicant_income = c2.number_input("8. Co-Applicant Monthly Income ($)", min_value=0, value=2400, step=200)
        loan_amount = c1.number_input("9. Loan Amount ($)", min_value=5000, value=240000, step=5000)
        loan_term = c2.selectbox("10. Loan Term (Months)", [60, 120, 180, 240, 360], index=4)
        credit_history = st.radio("11. Credit History", [1.0, 0.0], format_func=lambda x: "1 · Meets Guidelines" if x == 1.0 else "0 · Prior Delinquency", horizontal=True)

    # Feature engineering matching train_pipeline.py
    total_income = applicant_income + coapplicant_income
    monthly_rate = 0.0675 / 12.0
    factor = (1 + monthly_rate) ** loan_term
    estimated_emi = loan_amount * (monthly_rate * factor) / (factor - 1)
    emi_ratio = estimated_emi / max(total_income, 1.0)
    balance_income = total_income - estimated_emi

    input_df = pd.DataFrame([{
        "Gender": gender,
        "Married": married,
        "Dependents": dependents,
        "Education": education,
        "Self_Employed": self_employed,
        "Property_Area": property_area,
        "ApplicantIncome": float(applicant_income),
        "CoapplicantIncome": float(coapplicant_income),
        "LoanAmount": float(loan_amount),
        "Loan_Amount_Term": float(loan_term),
        "Credit_History": float(credit_history),
        "TotalIncome": float(total_income),
        "TotalIncome_Log": float(np.log1p(total_income)),
        "LoanAmount_Log": float(np.log1p(loan_amount)),
        "Estimated_EMI": float(estimated_emi),
        "EMI_to_Income_Ratio": float(emi_ratio),
        "Balance_Income": float(balance_income),
    }])

    probs = pipeline.predict_proba(input_df)[0]
    approve_prob = float(probs[1]) * 100
    reject_prob = float(probs[0]) * 100

    with col_report:
        st.subheader("Eligibility Prediction Report")
        if approve_prob >= 65:
            st.success(f"Recommended: APPROVED ({approve_prob:.1f}% probability)")
        elif approve_prob >= 45:
            st.warning(f"Recommended: MANUAL REVIEW ({approve_prob:.1f}% probability)")
        else:
            st.error(f"Recommended: REJECTED ({approve_prob:.1f}% probability)")

        fig, ax = plt.subplots(figsize=(5, 2.2))
        ax.barh(["Rejection", "Approval"], [reject_prob, approve_prob], color=["#BA1A1A", "#15803D"])
        ax.set_xlim(0, 100)
        ax.set_xlabel("Probability (%)")
        st.pyplot(fig)

        m1, m2, m3 = st.columns(3)
        m1.metric("Est. Monthly EMI", f"${estimated_emi:,.0f}")
        m2.metric("EMI-to-Income", f"{emi_ratio * 100:.1f}%")
        m3.metric("Balance Income", f"${balance_income:,.0f}")

with tab_eval:
    st.subheader("5-Model Scikit-learn Comparison (Stratified 5-Fold CV & Test Set)")
    if "model_comparison" in metrics:
        st.dataframe(pd.DataFrame(metrics["model_comparison"]), use_container_width=True)

    c_img1, c_img2, c_img3 = st.columns(3)
    plots_dir = ARTIFACTS_DIR / "plots"
    if (plots_dir / "roc_curves.png").exists():
        c_img1.image(str(plots_dir / "roc_curves.png"), caption="ROC-AUC Comparison")
    if (plots_dir / "confusion_matrix.png").exists():
        c_img2.image(str(plots_dir / "confusion_matrix.png"), caption="Confusion Matrix")
    if (plots_dir / "feature_importance.png").exists():
        c_img3.image(str(plots_dir / "feature_importance.png"), caption="Feature Importance")
