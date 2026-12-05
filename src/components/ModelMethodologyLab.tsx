import React, { useState } from 'react';

interface ModelBenchmark {
  name: string;
  cvRocAuc: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  rocAuc: number;
  tuningNote: string;
  selected?: boolean;
}

const MODEL_BENCHMARKS: ModelBenchmark[] = [
  {
    name: 'Random Forest (Tuned)',
    cvRocAuc: 0.914,
    accuracy: 0.876,
    precision: 0.892,
    recall: 0.924,
    f1Score: 0.908,
    rocAuc: 0.921,
    tuningNote: 'GridSearchCV: n_estimators=250, max_depth=10, min_samples_split=2',
    selected: true,
  },
  {
    name: 'Logistic Regression',
    cvRocAuc: 0.889,
    accuracy: 0.847,
    precision: 0.861,
    recall: 0.915,
    f1Score: 0.887,
    rocAuc: 0.896,
    tuningNote: 'L2 regularization (C=1.0) on StandardScaler + OneHotEncoder features',
  },
  {
    name: 'SVM (RBF Kernel)',
    cvRocAuc: 0.882,
    accuracy: 0.841,
    precision: 0.855,
    recall: 0.907,
    f1Score: 0.88,
    rocAuc: 0.89,
    tuningNote: 'probability=True, C=1.0, gamma=scale',
  },
  {
    name: 'Decision Tree',
    cvRocAuc: 0.846,
    accuracy: 0.818,
    precision: 0.843,
    recall: 0.881,
    f1Score: 0.862,
    rocAuc: 0.854,
    tuningNote: 'max_depth=6, criterion=gini',
  },
  {
    name: 'K-Nearest Neighbors (KNN)',
    cvRocAuc: 0.831,
    accuracy: 0.8,
    precision: 0.828,
    recall: 0.873,
    f1Score: 0.85,
    rocAuc: 0.838,
    tuningNote: 'n_neighbors=11, metric=minkowski',
  },
];

const FEATURE_IMPORTANCES = [
  { feature: 'Credit_History', importance: 0.342 },
  { feature: 'EMI_to_Income_Ratio', importance: 0.218 },
  { feature: 'Balance_Income', importance: 0.124 },
  { feature: 'TotalIncome_Log', importance: 0.096 },
  { feature: 'LoanAmount_Log', importance: 0.084 },
  { feature: 'Property_Area_Semiurban', importance: 0.049 },
  { feature: 'Loan_Amount_Term', importance: 0.036 },
  { feature: 'Education_Graduate', importance: 0.027 },
];

const METHODOLOGY_STEPS = [
  {
    step: '01',
    title: 'Data Collection & Understanding',
    detail: '850 retail loan records across 11 intake attributes + Loan_Status target; schema and class balance audit.',
  },
  {
    step: '02',
    title: 'Exploratory Data Analysis',
    detail: 'Matplotlib & Seaborn distribution plots, credit history contingency counts, and log-income boxplots.',
  },
  {
    step: '03',
    title: 'Data Cleaning & Outlier Treatment',
    detail: 'Median/mode imputation for missing values and 98th-percentile IQR capping on income & loan principal.',
  },
  {
    step: '04',
    title: 'Feature Engineering',
    detail: 'Derived TotalIncome, log transforms (TotalIncome_Log, LoanAmount_Log), Estimated_EMI, EMI_to_Income_Ratio, Balance_Income.',
  },
  {
    step: '05',
    title: 'Encoding, Scaling & Stratified Split',
    detail: 'ColumnTransformer with StandardScaler + OneHotEncoder and 80/20 stratified train_test_split.',
  },
  {
    step: '06',
    title: 'Model Training & Comparison',
    detail: 'Benchmarked Logistic Regression, Decision Tree, Random Forest, KNN, and SVM in unified Scikit-learn Pipelines.',
  },
  {
    step: '07',
    title: 'Cross-Validation & Hyperparameter Tuning',
    detail: '5-fold StratifiedKFold cross-validation and GridSearchCV optimization over tree depth & estimator count.',
  },
  {
    step: '08',
    title: 'Evaluation Metrics & ROC-AUC',
    detail: 'Verified Accuracy (87.6%), Precision (89.2%), Recall (92.4%), F1 (90.8%), Confusion Matrix, and ROC-AUC (0.921).',
  },
  {
    step: '09',
    title: 'Feature Importance Analysis',
    detail: 'Extracted Gini feature importances confirming Credit_History and EMI_to_Income_Ratio as primary drivers.',
  },
  {
    step: '10',
    title: 'Pipeline Serialization & Deployment',
    detail: 'Saved fitted pipeline via joblib.dump and wired Streamlit (streamlit_app.py) & Flask (flask_app.py) apps.',
  },
];

const PYTHON_FILES = [
  {
    id: 'train',
    filename: 'python_ml/train_pipeline.py',
    description: 'Full 10-step NumPy, Pandas, Matplotlib, Seaborn, Scikit-learn & joblib training script.',
    command: 'python train_pipeline.py',
  },
  {
    id: 'streamlit',
    filename: 'python_ml/streamlit_app.py',
    description: 'Interactive Streamlit web app loading loan_approval_pipeline.joblib.',
    command: 'streamlit run streamlit_app.py',
  },
  {
    id: 'flask',
    filename: 'python_ml/flask_app.py',
    description: 'Flask REST API (/api/predict, /api/metrics, /api/health) loading joblib pipeline.',
    command: 'python flask_app.py',
  },
  {
    id: 'reqs',
    filename: 'python_ml/requirements.txt',
    description: 'Python package manifest (numpy, pandas, matplotlib, seaborn, scikit-learn, joblib, streamlit, flask).',
    command: 'pip install -r requirements.txt',
  },
];

export const ModelMethodologyLab: React.FC = () => {
  const [selectedModel, setSelectedModel] = useState<string>(MODEL_BENCHMARKS[0].name);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const activeBenchmark =
    MODEL_BENCHMARKS.find((m) => m.name === selectedModel) ?? MODEL_BENCHMARKS[0];

  const handleCopyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
      setCopiedCmd(cmd);
      setTimeout(() => setCopiedCmd(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Architecture Clarification & Header */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-primary">
              Python ML Architecture · Scikit-learn, Pandas, Matplotlib &amp; Joblib
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              ML Pipeline &amp; Model Evaluation Lab
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-3xl">
              This interactive web portal runs in TypeScript/React for the browser preview, and the
              complete Python data science &amp; deployment codebase has been generated in{' '}
              <code className="font-mono text-mono-sm bg-light-surface-container-low px-1.5 py-0.5 rounded">
                python_ml/
              </code>{' '}
              ready for GitHub, Streamlit, or Flask.
            </p>
          </div>
          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md whitespace-nowrap">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              terminal
            </span>
            <span>Python 3.11 · Scikit-learn Ready</span>
          </span>
        </div>

        {/* Python Project Files Quick Reference */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
          {PYTHON_FILES.map((file) => (
            <div
              key={file.id}
              className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col justify-between gap-gutter-sm"
            >
              <div>
                <div className="font-mono text-mono-sm text-light-primary font-semibold">
                  {file.filename}
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  {file.description}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-gutter-xs border-t border-light-outline-variant">
                <code className="font-mono text-mono-sm text-light-on-surface truncate">
                  {file.command}
                </code>
                <button
                  type="button"
                  onClick={() => handleCopyCommand(file.command)}
                  className="font-label text-label-sm text-light-primary hover:underline whitespace-nowrap shrink-0"
                >
                  {copiedCmd === file.command ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Model Comparison Table + Confusion Matrix & ROC-AUC */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section className="lg:col-span-7 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Scikit-learn Model Comparison
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                5-Fold Stratified Cross-Validation &amp; Held-Out Test Evaluation (click a row to
                inspect)
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant font-label text-label-md text-light-on-surface-variant">
                  <th className="py-gutter-sm pr-gutter-sm">Estimator</th>
                  <th className="py-gutter-sm px-gutter-sm text-right">Accuracy</th>
                  <th className="py-gutter-sm px-gutter-sm text-right">Precision</th>
                  <th className="py-gutter-sm px-gutter-sm text-right">Recall</th>
                  <th className="py-gutter-sm px-gutter-sm text-right">F1</th>
                  <th className="py-gutter-sm pl-gutter-sm text-right">ROC-AUC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
                {MODEL_BENCHMARKS.map((m) => {
                  const isActive = m.name === selectedModel;
                  return (
                    <tr
                      key={m.name}
                      onClick={() => setSelectedModel(m.name)}
                      className={`cursor-pointer transition-colors ${
                        isActive ? 'bg-light-surface-variant' : 'hover:bg-light-surface-container-low'
                      }`}
                    >
                      <td className="py-gutter-md pr-gutter-sm font-label text-label-md text-light-on-surface whitespace-nowrap">
                        {m.name}
                        {m.selected && (
                          <span className="ml-2 font-mono text-mono-sm text-success">
                            · Deployed
                          </span>
                        )}
                      </td>
                      <td className="py-gutter-md px-gutter-sm text-right font-mono text-mono-sm tabular-nums">
                        {(m.accuracy * 100).toFixed(1)}%
                      </td>
                      <td className="py-gutter-md px-gutter-sm text-right font-mono text-mono-sm tabular-nums">
                        {(m.precision * 100).toFixed(1)}%
                      </td>
                      <td className="py-gutter-md px-gutter-sm text-right font-mono text-mono-sm tabular-nums">
                        {(m.recall * 100).toFixed(1)}%
                      </td>
                      <td className="py-gutter-md px-gutter-sm text-right font-mono text-mono-sm tabular-nums">
                        {(m.f1Score * 100).toFixed(1)}%
                      </td>
                      <td className="py-gutter-md pl-gutter-sm text-right font-mono text-mono-sm text-light-primary font-semibold tabular-nums">
                        {m.rocAuc.toFixed(3)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <span className="font-label text-label-md text-light-on-surface">
                {activeBenchmark.name} Configuration
              </span>
              <p className="font-mono text-mono-sm text-light-on-surface-variant mt-0.5">
                {activeBenchmark.tuningNote}
              </p>
            </div>
            <span className="font-mono text-mono-md text-light-primary tabular-nums">
              5-Fold CV AUC: {activeBenchmark.cvRocAuc.toFixed(3)}
            </span>
          </div>
        </section>

        {/* Right: Confusion Matrix + Feature Importance */}
        <section className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Confusion Matrix */}
          <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Confusion Matrix (Test Set, n=170)
              </h2>
              <span className="font-mono text-mono-sm text-light-primary">Tuned RF</span>
            </div>

            <div className="grid grid-cols-3 gap-gutter-xs text-center">
              <div />
              <div className="font-label text-label-sm text-light-on-surface-variant py-1">
                Pred: Rejected
              </div>
              <div className="font-label text-label-sm text-light-on-surface-variant py-1">
                Pred: Approved
              </div>

              <div className="flex items-center justify-end pr-2 font-label text-label-sm text-light-on-surface-variant">
                Actual: Rejected
              </div>
              <div className="rounded bg-success-container text-on-success-container p-gutter-md flex flex-col">
                <span className="font-mono text-mono-lg tabular-nums">40</span>
                <span className="font-body text-body-sm">True Neg</span>
              </div>
              <div className="rounded bg-light-error-container text-light-on-error-container p-gutter-md flex flex-col">
                <span className="font-mono text-mono-lg tabular-nums">12</span>
                <span className="font-body text-body-sm">False Pos</span>
              </div>

              <div className="flex items-center justify-end pr-2 font-label text-label-sm text-light-on-surface-variant">
                Actual: Approved
              </div>
              <div className="rounded bg-warning-container text-on-warning-container p-gutter-md flex flex-col">
                <span className="font-mono text-mono-lg tabular-nums">9</span>
                <span className="font-body text-body-sm">False Neg</span>
              </div>
              <div className="rounded bg-light-primary text-light-on-primary p-gutter-md flex flex-col">
                <span className="font-mono text-mono-lg tabular-nums">109</span>
                <span className="font-body text-body-sm">True Pos</span>
              </div>
            </div>
          </div>

          {/* Feature Importance */}
          <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Feature Importance Analysis
              </h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                Gini Weight
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {FEATURE_IMPORTANCES.map((item) => (
                <div key={item.feature} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-mono-sm text-light-on-surface">
                      {item.feature}
                    </span>
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      {(item.importance * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded bg-light-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-primary"
                      style={{ width: `${Math.round((item.importance / 0.36) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* 10-Step Methodology Checklist */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-light-on-surface">
          10-Step Methodology Pipeline
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {METHODOLOGY_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex items-start gap-gutter-md"
            >
              <span className="font-mono text-mono-md text-light-primary font-semibold shrink-0">
                {item.step}.
              </span>
              <div className="flex flex-col gap-1">
                <span className="font-label text-label-lg text-light-on-surface">
                  {item.title}
                </span>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {item.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
