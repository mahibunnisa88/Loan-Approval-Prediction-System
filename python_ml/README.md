# Meridian Underwrite — Python ML Pipeline

End-to-end Python machine learning package implementing the 10-step Bank Loan Approval methodology.

## Tech Stack
- **Language:** Python 3.10+
- **Data & Visualization:** NumPy, Pandas, Matplotlib, Seaborn
- **Modeling & Serialization:** Scikit-learn (`LogisticRegression`, `DecisionTreeClassifier`, `RandomForestClassifier`, `KNeighborsClassifier`, `SVC`), `joblib`
- **Deployment:** Streamlit (`streamlit_app.py`) or Flask (`flask_app.py`)

## Quickstart

```bash
cd python_ml
pip install -r requirements.txt

# 1. Run all 10 steps (EDA, cleaning, feature engineering, CV + GridSearchCV, evaluation, joblib save)
python train_pipeline.py

# 2a. Launch Streamlit UI
streamlit run streamlit_app.py

# 2b. Or launch Flask API
python flask_app.py
```
