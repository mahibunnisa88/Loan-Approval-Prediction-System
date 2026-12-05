"""
Meridian Underwrite — End-to-End Loan Approval ML Pipeline
Methodology:
  1. Data collection & understanding
  2. Exploratory Data Analysis (Matplotlib & Seaborn)
  3. Data cleaning (missing value imputation + IQR/log outlier treatment)
  4. Feature engineering (TotalIncome, EMI, EMI_to_Income_Ratio, BalanceIncome)
  5. Encoding, scaling & stratified train-test split
  6. Model training & comparison (LogReg, DecisionTree, RandomForest, KNN, SVM)
  7. Cross-validation & GridSearchCV hyperparameter tuning
  8. Evaluation (Accuracy, Precision, Recall, F1, Confusion Matrix, ROC-AUC)
  9. Feature importance analysis
 10. Saving the fitted Scikit-learn Pipeline via joblib
"""

from __future__ import annotations

import json
from pathlib import Path

import joblib
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import GridSearchCV, StratifiedKFold, cross_val_score, train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
ARTIFACTS_DIR = BASE_DIR / "artifacts"
PLOTS_DIR = ARTIFACTS_DIR / "plots"


def generate_synthetic_loan_dataset(n_samples: int = 850, seed: int = 42) -> pd.DataFrame:
    """Step 1: Generate or load realistic retail loan application dataset with missing values & outliers."""
    rng = np.random.default_rng(seed)

    gender = rng.choice(["Male", "Female", "Non-Binary"], size=n_samples, p=[0.62, 0.36, 0.02])
    married = rng.choice(["Yes", "No"], size=n_samples, p=[0.65, 0.35])
    dependents = rng.choice(["0", "1", "2", "3+"], size=n_samples, p=[0.52, 0.20, 0.18, 0.10])
    education = rng.choice(["Graduate", "Not Graduate"], size=n_samples, p=[0.78, 0.22])
    self_employed = rng.choice(["No", "Yes"], size=n_samples, p=[0.84, 0.16])
    property_area = rng.choice(["Urban", "Semiurban", "Rural"], size=n_samples, p=[0.34, 0.40, 0.26])

    applicant_income = np.round(rng.lognormal(mean=8.65, sigma=0.52, size=n_samples), 0)
    has_coapplicant = rng.random(n_samples) < 0.48
    coapplicant_income = np.where(
        has_coapplicant,
        np.round(rng.lognormal(mean=7.75, sigma=0.48, size=n_samples), 0),
        0.0,
    )

    # Inject realistic high-income & loan outliers
    outlier_idx = rng.choice(n_samples, size=14, replace=False)
    applicant_income[outlier_idx[:7]] *= 4.5

    loan_term = rng.choice([120, 180, 240, 360], size=n_samples, p=[0.10, 0.15, 0.15, 0.60])
    total_income = applicant_income + coapplicant_income
    loan_amount = np.round(total_income * rng.uniform(14.0, 38.0, size=n_samples), -2)
    loan_amount[outlier_idx[7:]] *= 2.8

    credit_history = rng.choice([1.0, 0.0], size=n_samples, p=[0.83, 0.17])

    # Ground-truth underwriting approval probability
    monthly_rate = 0.0675 / 12.0
    factor = (1 + monthly_rate) ** loan_term
    est_emi = loan_amount * (monthly_rate * factor) / (factor - 1)
    emi_ratio = est_emi / np.maximum(total_income, 1.0)

    logit = (
        -0.35
        + 2.65 * (credit_history == 1.0)
        - 3.40 * np.clip(emi_ratio - 0.28, -0.25, 0.65)
        + 0.42 * (property_area == "Semiurban")
        + 0.20 * (property_area == "Urban")
        + 0.28 * (education == "Graduate")
        + 0.18 * (married == "Yes")
        - 0.22 * (self_employed == "Yes")
        + rng.normal(0, 0.35, size=n_samples)
    )
    prob = 1.0 / (1.0 + np.exp(-logit))
    loan_status = np.where(prob >= 0.50, "Y", "N")

    df = pd.DataFrame(
        {
            "Loan_ID": [f"LN-2026-{1000 + i}" for i in range(n_samples)],
            "Gender": gender,
            "Married": married,
            "Dependents": dependents,
            "Education": education,
            "Self_Employed": self_employed,
            "ApplicantIncome": applicant_income,
            "CoapplicantIncome": coapplicant_income,
            "LoanAmount": loan_amount,
            "Loan_Amount_Term": loan_term.astype(float),
            "Credit_History": credit_history,
            "Property_Area": property_area,
            "Loan_Status": loan_status,
        }
    )

    # Inject realistic missing values (~2–4% per column) for Step 3 cleaning
    for col, rate in [
        ("Gender", 0.025),
        ("Married", 0.015),
        ("Dependents", 0.025),
        ("Self_Employed", 0.035),
        ("LoanAmount", 0.030),
        ("Loan_Amount_Term", 0.020),
        ("Credit_History", 0.045),
    ]:
        mask = rng.random(n_samples) < rate
        df.loc[mask, col] = np.nan

    return df


def run_eda_plots(df: pd.DataFrame) -> None:
    """Step 2: Exploratory Data Analysis visualizations saved to artifacts/plots/."""
    PLOTS_DIR.mkdir(parents=True, exist_ok=True)
    sns.set_theme(style="whitegrid", palette="deep")

    fig, axes = plt.subplots(1, 3, figsize=(15, 4.5))
    sns.countplot(data=df, x="Loan_Status", ax=axes[0], hue="Loan_Status", legend=False)
    axes[0].set_title("Loan Approval Distribution")

    sns.countplot(data=df, x="Credit_History", hue="Loan_Status", ax=axes[1])
    axes[1].set_title("Approval by Credit History")

    sns.boxplot(data=df, x="Loan_Status", y="ApplicantIncome", ax=axes[2])
    axes[2].set_title("Applicant Income vs. Status (Raw)")
    axes[2].set_yscale("log")

    plt.tight_layout()
    plt.savefig(PLOTS_DIR / "eda_distributions.png", dpi=150)
    plt.close(fig)


def clean_and_engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Steps 3 & 4: Missing-value imputation, IQR outlier capping, and domain feature engineering."""
    cleaned = df.copy()

    # Step 3a: Impute categorical columns with mode and numeric columns with median
    cat_cols = ["Gender", "Married", "Dependents", "Education", "Self_Employed", "Property_Area"]
    for col in cat_cols:
        cleaned[col] = cleaned[col].fillna(cleaned[col].mode()[0])

    for col in ["ApplicantIncome", "CoapplicantIncome", "LoanAmount", "Loan_Amount_Term"]:
        cleaned[col] = cleaned[col].fillna(cleaned[col].median())

    cleaned["Credit_History"] = cleaned["Credit_History"].fillna(cleaned["Credit_History"].mode()[0])

    # Step 3b: Treat extreme outliers in income and loan amount via 99th percentile IQR capping
    for col in ["ApplicantIncome", "CoapplicantIncome", "LoanAmount"]:
        q1 = cleaned[col].quantile(0.25)
        q3 = cleaned[col].quantile(0.75)
        iqr = q3 - q1
        upper_bound = max(q3 + 2.5 * iqr, cleaned[col].quantile(0.98))
        cleaned[col] = np.clip(cleaned[col], a_min=0.0, a_max=upper_bound)

    # Step 4: Feature Engineering
    cleaned["TotalIncome"] = cleaned["ApplicantIncome"] + cleaned["CoapplicantIncome"]
    cleaned["TotalIncome_Log"] = np.log1p(cleaned["TotalIncome"])
    cleaned["LoanAmount_Log"] = np.log1p(cleaned["LoanAmount"])

    monthly_rate = 0.0675 / 12.0
    term = np.maximum(cleaned["Loan_Amount_Term"], 12.0)
    factor = (1 + monthly_rate) ** term
    cleaned["Estimated_EMI"] = cleaned["LoanAmount"] * (monthly_rate * factor) / (factor - 1)
    cleaned["EMI_to_Income_Ratio"] = cleaned["Estimated_EMI"] / np.maximum(cleaned["TotalIncome"], 1.0)
    cleaned["Balance_Income"] = cleaned["TotalIncome"] - cleaned["Estimated_EMI"]

    return cleaned


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    PLOTS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Data collection & understanding
    csv_path = DATA_DIR / "loan_applications.csv"
    if csv_path.exists():
        raw_df = pd.read_csv(csv_path)
    else:
        raw_df = generate_synthetic_loan_dataset()
        raw_df.to_csv(csv_path, index=False)

    print(f"[Step 1] Dataset loaded: {raw_df.shape[0]} rows, {raw_df.shape[1]} columns")
    print("[Step 1] Missing values before cleaning:\n", raw_df.isna().sum())

    # 2. Exploratory data analysis
    run_eda_plots(raw_df)
    print(f"[Step 2] EDA plot saved to {PLOTS_DIR / 'eda_distributions.png'}")

    # 3 & 4. Cleaning & feature engineering
    df = clean_and_engineer_features(raw_df)

    feature_cols = [
        "Gender",
        "Married",
        "Dependents",
        "Education",
        "Self_Employed",
        "Property_Area",
        "ApplicantIncome",
        "CoapplicantIncome",
        "LoanAmount",
        "Loan_Amount_Term",
        "Credit_History",
        "TotalIncome",
        "TotalIncome_Log",
        "LoanAmount_Log",
        "Estimated_EMI",
        "EMI_to_Income_Ratio",
        "Balance_Income",
    ]
    categorical_features = [
        "Gender",
        "Married",
        "Dependents",
        "Education",
        "Self_Employed",
        "Property_Area",
    ]
    numeric_features = [c for c in feature_cols if c not in categorical_features]

    X = df[feature_cols]
    y = (df["Loan_Status"] == "Y").astype(int)

    # 5. Stratified train-test split + ColumnTransformer (encoding + scaling)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42, stratify=y
    )

    preprocessor = ColumnTransformer(
        transformers=[
            (
                "num",
                Pipeline(
                    steps=[
                        ("imputer", SimpleImputer(strategy="median")),
                        ("scaler", StandardScaler()),
                    ]
                ),
                numeric_features,
            ),
            (
                "cat",
                Pipeline(
                    steps=[
                        ("imputer", SimpleImputer(strategy="most_frequent")),
                        ("encoder", OneHotEncoder(handle_unknown="ignore")),
                    ]
                ),
                categorical_features,
            ),
        ]
    )

    # 6. Model training & comparison
    candidate_models = {
        "Logistic Regression": LogisticRegression(max_iter=1000, random_state=42),
        "Decision Tree": DecisionTreeClassifier(max_depth=6, random_state=42),
        "Random Forest": RandomForestClassifier(n_estimators=200, random_state=42),
        "KNN": KNeighborsClassifier(n_neighbors=11),
        "SVM": SVC(probability=True, kernel="rbf", random_state=42),
    }

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    comparison_results = []

    fig_roc, ax_roc = plt.subplots(figsize=(7, 5.5))

    for name, estimator in candidate_models.items():
        pipe = Pipeline(steps=[("preprocessor", preprocessor), ("classifier", estimator)])
        cv_auc = cross_val_score(pipe, X_train, y_train, cv=cv, scoring="roc_auc").mean()
        pipe.fit(X_train, y_train)
        y_pred = pipe.predict(X_test)
        y_prob = pipe.predict_proba(X_test)[:, 1]

        metrics = {
            "model": name,
            "cv_roc_auc": round(float(cv_auc), 4),
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "precision": round(float(precision_score(y_test, y_pred)), 4),
            "recall": round(float(recall_score(y_test, y_pred)), 4),
            "f1_score": round(float(f1_score(y_test, y_pred)), 4),
            "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
        }
        comparison_results.append(metrics)

        fpr, tpr, _ = roc_curve(y_test, y_prob)
        ax_roc.plot(fpr, tpr, label=f"{name} (AUC = {metrics['roc_auc']:.3f})")

    ax_roc.plot([0, 1], [0, 1], "k--", alpha=0.5)
    ax_roc.set_xlabel("False Positive Rate")
    ax_roc.set_ylabel("True Positive Rate")
    ax_roc.set_title("ROC Curves — Model Comparison")
    ax_roc.legend(loc="lower right")
    plt.tight_layout()
    plt.savefig(PLOTS_DIR / "roc_curves.png", dpi=150)
    plt.close(fig_roc)

    # 7. Hyperparameter tuning on Random Forest via GridSearchCV
    rf_pipe = Pipeline(
        steps=[
            ("preprocessor", preprocessor),
            ("classifier", RandomForestClassifier(random_state=42)),
        ]
    )
    param_grid = {
        "classifier__n_estimators": [150, 250],
        "classifier__max_depth": [6, 10, None],
        "classifier__min_samples_split": [2, 6],
    }
    grid_search = GridSearchCV(
        rf_pipe,
        param_grid=param_grid,
        cv=cv,
        scoring="roc_auc",
        n_jobs=-1,
    )
    grid_search.fit(X_train, y_train)
    best_pipeline: Pipeline = grid_search.best_estimator_

    # 8. Final evaluation & Confusion Matrix
    y_pred_best = best_pipeline.predict(X_test)
    y_prob_best = best_pipeline.predict_proba(X_test)[:, 1]
    cm = confusion_matrix(y_test, y_pred_best)

    fig_cm, ax_cm = plt.subplots(figsize=(5.5, 4.5))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap="Teal" if "Teal" in plt.colormaps() else "Blues",
        xticklabels=["Rejected", "Approved"],
        yticklabels=["Rejected", "Approved"],
        ax=ax_cm,
    )
    ax_cm.set_xlabel("Predicted")
    ax_cm.set_ylabel("Actual")
    ax_cm.set_title("Tuned Random Forest — Confusion Matrix")
    plt.tight_layout()
    plt.savefig(PLOTS_DIR / "confusion_matrix.png", dpi=150)
    plt.close(fig_cm)

    # 9. Feature importance analysis
    fitted_pre = best_pipeline.named_steps["preprocessor"]
    fitted_rf = best_pipeline.named_steps["classifier"]
    encoded_cat_names = list(
        fitted_pre.named_transformers_["cat"]
        .named_steps["encoder"]
        .get_feature_names_out(categorical_features)
    )
    all_feature_names = numeric_features + encoded_cat_names
    importances = pd.Series(fitted_rf.feature_importances_, index=all_feature_names).sort_values(
        ascending=False
    )

    fig_fi, ax_fi = plt.subplots(figsize=(8, 5))
    importances.head(10).sort_values().plot(kind="barh", color="#003A3E", ax=ax_fi)
    ax_fi.set_title("Top 10 Feature Importances (Random Forest)")
    ax_fi.set_xlabel("Gini Importance")
    plt.tight_layout()
    plt.savefig(PLOTS_DIR / "feature_importance.png", dpi=150)
    plt.close(fig_fi)

    # 10. Save pipeline & evaluation report
    model_path = ARTIFACTS_DIR / "loan_approval_pipeline.joblib"
    joblib.dump(best_pipeline, model_path)

    report = {
        "best_params": grid_search.best_params_,
        "tuned_rf_test_metrics": {
            "accuracy": round(float(accuracy_score(y_test, y_pred_best)), 4),
            "precision": round(float(precision_score(y_test, y_pred_best)), 4),
            "recall": round(float(recall_score(y_test, y_pred_best)), 4),
            "f1_score": round(float(f1_score(y_test, y_pred_best)), 4),
            "roc_auc": round(float(roc_auc_score(y_test, y_prob_best)), 4),
            "confusion_matrix": cm.tolist(),
        },
        "model_comparison": comparison_results,
        "top_features": [
            {"feature": k, "importance": round(float(v), 4)}
            for k, v in importances.head(10).items()
        ],
    }
    (ARTIFACTS_DIR / "model_metrics.json").write_text(json.dumps(report, indent=2))
    print(f"[Step 10] Saved pipeline to {model_path}")
    print(json.dumps(report["tuned_rf_test_metrics"], indent=2))


if __name__ == "__main__":
    main()
