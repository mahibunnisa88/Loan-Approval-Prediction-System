import React, { useMemo, useState } from 'react';
import { APPLICANTS, evaluateLoanEligibility } from '../data/underwritingData';
import {
  DecisionStatus,
  DependentsCount,
  EducationLevel,
  GenderOption,
  LoanApplicationRecord,
  LoanIntakeFields,
  PortalRoute,
  PropertyArea,
  UnderwriterProfile,
} from '../types/underwriting';

interface LoanPredictionWorkbenchProps {
  currentUser: UnderwriterProfile;
  onSaveDecision: (record: LoanApplicationRecord) => void;
  onNavigate: (route: PortalRoute) => void;
}

const DEFAULT_FIELDS: LoanIntakeFields = {
  gender: 'Male',
  married: true,
  dependents: '1',
  education: 'Graduate',
  selfEmployed: false,
  applicantIncome: 8200,
  coapplicantIncome: 2400,
  loanAmount: 240000,
  loanTermMonths: 360,
  creditHistory: 1,
  propertyArea: 'Semiurban',
};

export const LoanPredictionWorkbench: React.FC<LoanPredictionWorkbenchProps> = ({
  currentUser,
  onSaveDecision,
  onNavigate,
}) => {
  const [selectedApplicantId, setSelectedApplicantId] = useState<string>(APPLICANTS[0].id);
  const [customApplicantName, setCustomApplicantName] = useState<string>('');
  const [purpose, setPurpose] = useState<string>('Primary Residence Mortgage');
  const [fields, setFields] = useState<LoanIntakeFields>(DEFAULT_FIELDS);
  const [decisionNotes, setDecisionNotes] = useState<string>(
    'Verified income documentation and bureau report align with underwriting thresholds.'
  );
  const [savedCase, setSavedCase] = useState<LoanApplicationRecord | null>(null);

  const report = useMemo(() => evaluateLoanEligibility(fields), [fields]);

  const applyPreset = (preset: 'prime' | 'borderline' | 'highrisk') => {
    setSavedCase(null);
    if (preset === 'prime') {
      setFields({
        gender: 'Female',
        married: true,
        dependents: '1',
        education: 'Graduate',
        selfEmployed: false,
        applicantIncome: 9600,
        coapplicantIncome: 3200,
        loanAmount: 265000,
        loanTermMonths: 360,
        creditHistory: 1,
        propertyArea: 'Semiurban',
      });
      setPurpose('Primary Residence Mortgage');
      setDecisionNotes('Strong combined income and clean credit history within prime DTI cap.');
    } else if (preset === 'borderline') {
      setFields({
        gender: 'Male',
        married: true,
        dependents: '2',
        education: 'Graduate',
        selfEmployed: true,
        applicantIncome: 5800,
        coapplicantIncome: 1100,
        loanAmount: 245000,
        loanTermMonths: 180,
        creditHistory: 1,
        propertyArea: 'Urban',
      });
      setPurpose('Practice Working Capital Term Loan');
      setDecisionNotes('Self-employed income verified; DTI near 32% threshold—requesting liquidity check.');
    } else {
      setFields({
        gender: 'Male',
        married: false,
        dependents: '3+',
        education: 'Not Graduate',
        selfEmployed: true,
        applicantIncome: 3900,
        coapplicantIncome: 0,
        loanAmount: 210000,
        loanTermMonths: 120,
        creditHistory: 0,
        propertyArea: 'Rural',
      });
      setPurpose('Commercial Expansion Facility');
      setDecisionNotes('Prior credit delinquency and elevated payment-to-income ratio exceed policy limits.');
    }
  };

  const handleRecordDecision = (decision: DecisionStatus) => {
    const chosenApplicant = APPLICANTS.find((a) => a.id === selectedApplicantId);
    const applicantName =
      selectedApplicantId === 'custom'
        ? customApplicantName.trim() || 'Walk-in Applicant'
        : chosenApplicant?.name ?? 'Aarav Mehta';
    const applicantId =
      selectedApplicantId === 'custom'
        ? `app-custom-${Date.now()}`
        : selectedApplicantId;

    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const caseNum = `LN-${yyyy}-${String(Math.floor(1000 + Math.random() * 8999))}`;
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const newRecord: LoanApplicationRecord = {
      id: `rec-${Date.now()}`,
      caseNumber: caseNum,
      applicantId,
      applicantName,
      submittedDate: `${yyyy}-${mm}-${dd}`,
      monthKey: `${yyyy}-${mm}`,
      monthLabel: `${monthNames[now.getMonth()]} ${yyyy}`,
      purpose: purpose.trim() || 'Retail Term Loan',
      fields: { ...fields },
      approvalProbability: report.approvalProbability,
      decision,
      underwriterId: currentUser.id,
      underwriterName: currentUser.name,
      decisionNotes:
        decisionNotes.trim() ||
        `Recorded as ${decision} by ${currentUser.name} (RF v2.4 probability ${report.approvalProbability}%).`,
    };

    onSaveDecision(newRecord);
    setSavedCase(newRecord);
  };

  const statusTone =
    report.recommendedDecision === 'Approved'
      ? {
          container: 'bg-success-container text-on-success-container border-success/30',
          icon: 'check_circle',
          label: 'Recommended: Approve',
        }
      : report.recommendedDecision === 'Rejected'
      ? {
          container: 'bg-light-error-container text-light-on-error-container border-light-error/30',
          icon: 'cancel',
          label: 'Recommended: Decline',
        }
      : {
          container: 'bg-warning-container text-on-warning-container border-warning/30',
          icon: 'pending',
          label: 'Manual Review Required',
        };

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Page Header */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-primary">
            11-Field Underwriting Intake · RF v2.4 Scoring
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
            Check Loan Eligibility
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
            Enter the applicant&apos;s 11 credit and income attributes below to compute real-time
            approval probabilities, factor contribution bars, and record an underwriting decision.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant mr-1">
            Load Scenario:
          </span>
          <button
            type="button"
            onClick={() => applyPreset('prime')}
            className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md whitespace-nowrap hover:bg-light-surface-container transition-colors duration-state-change"
          >
            Prime Borrower
          </button>
          <button
            type="button"
            onClick={() => applyPreset('borderline')}
            className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md whitespace-nowrap hover:bg-light-surface-container transition-colors duration-state-change"
          >
            Borderline DTI
          </button>
          <button
            type="button"
            onClick={() => applyPreset('highrisk')}
            className="px-gutter-md py-gutter-xs rounded border border-light-outline-variant bg-light-surface-container-low text-light-on-surface font-label text-label-md whitespace-nowrap hover:bg-light-surface-container transition-colors duration-state-change"
          >
            Credit Flag
          </button>
        </div>
      </section>

      {savedCase && (
        <section
          role="status"
          className="rounded-md bg-success-container border border-success/30 px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm text-on-success-container">
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              task_alt
            </span>
            <span className="font-body text-body-md">
              Case <strong className="font-mono">{savedCase.caseNumber}</strong> for{' '}
              <strong>{savedCase.applicantName}</strong> logged as{' '}
              <strong>{savedCase.decision}</strong> ({savedCase.approvalProbability}% model score).
            </span>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigate('applicant-history')}
              className="px-gutter-md py-gutter-xs rounded bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-md text-light-on-surface hover:bg-light-surface-container whitespace-nowrap"
            >
              View Loan History
            </button>
            <button
              type="button"
              onClick={() => onNavigate('employee-history')}
              className="px-gutter-md py-gutter-xs rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container whitespace-nowrap"
            >
              View Employee Log
            </button>
          </div>
        </section>
      )}

      {/* Two-column Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left: 11-Field Application Form */}
        <section className="lg:col-span-7 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-center justify-between border-b border-light-outline-variant pb-gutter-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Applicant &amp; Loan Intake (11 Fields)
            </h2>
            <button
              type="button"
              onClick={() => {
                setFields(DEFAULT_FIELDS);
                setSavedCase(null);
              }}
              className="font-label text-label-md text-light-primary hover:underline whitespace-nowrap"
            >
              Reset Defaults
            </button>
          </div>

          {/* Applicant Identity & Purpose */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md bg-light-surface-container-low p-gutter-md rounded border border-light-outline-variant">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Customer Record
              </span>
              <select
                value={selectedApplicantId}
                onChange={(e) => setSelectedApplicantId(e.target.value)}
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                {APPLICANTS.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name} ({app.city})
                  </option>
                ))}
                <option value="custom">+ New Walk-in Customer</option>
              </select>
            </label>

            {selectedApplicantId === 'custom' ? (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  New Customer Full Name
                </span>
                <input
                  type="text"
                  value={customApplicantName}
                  onChange={(e) => setCustomApplicantName(e.target.value)}
                  placeholder="e.g., Jordan Patel"
                  className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </label>
            ) : (
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-md text-light-on-surface">
                  Loan Purpose
                </span>
                <input
                  type="text"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
                />
              </label>
            )}
          </div>

          {/* 11 Standard Underwriting Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            {/* 1. Gender */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                1. Gender
              </span>
              <select
                value={fields.gender}
                onChange={(e) =>
                  setFields({ ...fields, gender: e.target.value as GenderOption })
                }
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-Binary">Non-Binary</option>
              </select>
            </label>

            {/* 2. Married */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                2. Marital Status
              </span>
              <select
                value={fields.married ? 'Yes' : 'No'}
                onChange={(e) => setFields({ ...fields, married: e.target.value === 'Yes' })}
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="Yes">Married</option>
                <option value="No">Single / Unmarried</option>
              </select>
            </label>

            {/* 3. Dependents */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                3. Dependents
              </span>
              <select
                value={fields.dependents}
                onChange={(e) =>
                  setFields({ ...fields, dependents: e.target.value as DependentsCount })
                }
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="0">0 Dependents</option>
                <option value="1">1 Dependent</option>
                <option value="2">2 Dependents</option>
                <option value="3+">3+ Dependents</option>
              </select>
            </label>

            {/* 4. Education */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                4. Education
              </span>
              <select
                value={fields.education}
                onChange={(e) =>
                  setFields({ ...fields, education: e.target.value as EducationLevel })
                }
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="Graduate">Graduate</option>
                <option value="Not Graduate">Not Graduate</option>
              </select>
            </label>

            {/* 5. Self Employed */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                5. Employment Type
              </span>
              <select
                value={fields.selfEmployed ? 'Yes' : 'No'}
                onChange={(e) =>
                  setFields({ ...fields, selfEmployed: e.target.value === 'Yes' })
                }
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="No">Salaried / W-2</option>
                <option value="Yes">Self-Employed</option>
              </select>
            </label>

            {/* 6. Property Area */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                6. Property Area
              </span>
              <select
                value={fields.propertyArea}
                onChange={(e) =>
                  setFields({ ...fields, propertyArea: e.target.value as PropertyArea })
                }
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              >
                <option value="Urban">Urban</option>
                <option value="Semiurban">Semiurban</option>
                <option value="Rural">Rural</option>
              </select>
            </label>

            {/* 7. Applicant Income */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                7. Applicant Monthly Income (USD)
              </span>
              <input
                type="number"
                min={0}
                step={100}
                value={fields.applicantIncome}
                onChange={(e) =>
                  setFields({
                    ...fields,
                    applicantIncome: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-mono text-mono-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
              />
            </label>

            {/* 8. Coapplicant Income */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                8. Co-Applicant Monthly Income (USD)
              </span>
              <input
                type="number"
                min={0}
                step={100}
                value={fields.coapplicantIncome}
                onChange={(e) =>
                  setFields({
                    ...fields,
                    coapplicantIncome: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-mono text-mono-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
              />
            </label>

            {/* 9. Loan Amount */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                9. Requested Loan Amount (USD)
              </span>
              <input
                type="number"
                min={5000}
                step={5000}
                value={fields.loanAmount}
                onChange={(e) =>
                  setFields({
                    ...fields,
                    loanAmount: Math.max(1000, Number(e.target.value) || 1000),
                  })
                }
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-mono text-mono-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
              />
            </label>

            {/* 10. Loan Amount Term */}
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                10. Loan Repayment Term
              </span>
              <select
                value={fields.loanTermMonths}
                onChange={(e) =>
                  setFields({ ...fields, loanTermMonths: Number(e.target.value) })
                }
                className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-mono text-mono-md text-light-on-surface tabular-nums focus:outline-none focus:border-light-primary"
              >
                <option value={60}>60 months (5 yr)</option>
                <option value={120}>120 months (10 yr)</option>
                <option value={180}>180 months (15 yr)</option>
                <option value={240}>240 months (20 yr)</option>
                <option value={360}>360 months (30 yr)</option>
              </select>
            </label>

            {/* 11. Credit History */}
            <div className="sm:col-span-2 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                11. Credit History (Bureau Guideline Check)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => setFields({ ...fields, creditHistory: 1 })}
                  className={`min-h-11 px-gutter-md py-gutter-sm rounded border text-left flex items-center justify-between transition-colors duration-state-change ${
                    fields.creditHistory === 1
                      ? 'bg-success-container border-success text-on-success-container'
                      : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  <span className="font-label text-label-md">
                    1 · Meets Credit Guidelines
                  </span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {fields.creditHistory === 1 ? 'check_circle' : 'radio_button_unchecked'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setFields({ ...fields, creditHistory: 0 })}
                  className={`min-h-11 px-gutter-md py-gutter-sm rounded border text-left flex items-center justify-between transition-colors duration-state-change ${
                    fields.creditHistory === 0
                      ? 'bg-light-error-container border-light-error text-light-on-error-container'
                      : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  <span className="font-label text-label-md">
                    0 · Prior Delinquency / Flagged
                  </span>
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {fields.creditHistory === 0 ? 'error' : 'radio_button_unchecked'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Decision Rationale & Action Buttons */}
          <div className="pt-gutter-md border-t border-light-outline-variant flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-md text-light-on-surface">
                Underwriter Decision Notes (Logged to Audit Trail)
              </span>
              <textarea
                rows={2}
                value={decisionNotes}
                onChange={(e) => setDecisionNotes(e.target.value)}
                className="rounded border border-light-outline bg-light-surface-container-lowest p-gutter-md font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Signing officer: <strong>{currentUser.name}</strong> ({currentUser.employeeCode})
              </span>
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  onClick={() => handleRecordDecision('Rejected')}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-10 rounded bg-light-error-container text-light-on-error-container border border-light-error/30 font-label text-label-lg whitespace-nowrap hover:opacity-90 transition-opacity"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                  <span>Record Rejection</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRecordDecision('Pending Review')}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-10 rounded bg-warning-container text-on-warning-container border border-warning/30 font-label text-label-lg whitespace-nowrap hover:opacity-90 transition-opacity"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    hourglass_top
                  </span>
                  <span>Manual Review</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRecordDecision('Approved')}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-10 rounded bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap hover:bg-light-primary-container transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    verified
                  </span>
                  <span>Record Approval</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Approval Report & Probability Bar Graphs */}
        <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
          {/* Prediction Summary & Probability Bar Graph */}
          <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl shadow-[0_8px_24px_-4px_rgba(15,82,87,0.08)] flex flex-col gap-gutter-lg">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Eligibility Report
              </h2>
              <span
                className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full border font-label text-label-md whitespace-nowrap ${statusTone.container}`}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  {statusTone.icon}
                </span>
                <span>{statusTone.label}</span>
              </span>
            </div>

            {/* Probability Bar Graph (Approval vs Rejection) */}
            <div className="flex flex-col gap-gutter-md bg-light-surface-container-low p-gutter-md rounded border border-light-outline-variant">
              <div className="flex items-baseline justify-between">
                <span className="font-label text-label-md text-light-on-surface">
                  Approval vs. Rejection Probability
                </span>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  Model: RF v2.4
                </span>
              </div>

              {/* Approval Bar */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-light-on-surface">
                    Approval Probability
                  </span>
                  <span className="font-mono text-mono-md text-success tabular-nums">
                    {report.approvalProbability}%
                  </span>
                </div>
                <div className="w-full h-5 rounded bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full bg-success transition-all duration-meter-update ease-meter-update"
                    style={{ width: `${report.approvalProbability}%` }}
                  />
                </div>
              </div>

              {/* Rejection Bar */}
              <div className="flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-body text-body-sm text-light-on-surface">
                    Rejection Probability
                  </span>
                  <span className="font-mono text-mono-md text-light-error tabular-nums">
                    {report.rejectionProbability}%
                  </span>
                </div>
                <div className="w-full h-5 rounded bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full bg-light-error transition-all duration-meter-update ease-meter-update"
                    style={{ width: `${report.rejectionProbability}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Computed Debt Ratios */}
            <div className="grid grid-cols-3 gap-gutter-sm">
              <div className="rounded bg-light-surface-container-low p-gutter-md border border-light-outline-variant flex flex-col gap-1">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Est. Payment
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  ${report.monthlyInstallment.toLocaleString()}/mo
                </span>
              </div>
              <div className="rounded bg-light-surface-container-low p-gutter-md border border-light-outline-variant flex flex-col gap-1">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Est. DTI
                </span>
                <span
                  className={`font-mono text-mono-md tabular-nums ${
                    report.dtiPercent <= 36
                      ? 'text-success'
                      : report.dtiPercent <= 45
                      ? 'text-warning'
                      : 'text-light-error'
                  }`}
                >
                  {report.dtiPercent}%
                </span>
              </div>
              <div className="rounded bg-light-surface-container-low p-gutter-md border border-light-outline-variant flex flex-col gap-1">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Loan-to-Income
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {report.ltiRatio}x
                </span>
              </div>
            </div>

            {/* Feature Contribution Bar Graph */}
            <div className="flex flex-col gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
              <div className="flex items-center justify-between">
                <h3 className="font-title text-title-md text-light-on-surface">
                  Factor Impact Breakdown
                </h3>
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  pts contribution
                </span>
              </div>

              <div className="flex flex-col gap-gutter-md">
                {report.factorContributions.map((item) => {
                  const isPositive = item.impactScore >= 0;
                  const barWidth = Math.min(100, Math.abs(item.impactScore) * 2.4);
                  return (
                    <div key={item.factor} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-gutter-sm">
                        <span className="font-label text-label-md text-light-on-surface">
                          {item.factor}
                        </span>
                        <span
                          className={`font-mono text-mono-sm tabular-nums ${
                            isPositive ? 'text-success' : 'text-light-error'
                          }`}
                        >
                          {isPositive ? `+${item.impactScore}` : item.impactScore} pts
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded bg-light-surface-container-high overflow-hidden">
                        <div
                          className={`h-full transition-all duration-meter-update ease-meter-update ${
                            isPositive ? 'bg-light-primary' : 'bg-light-error'
                          }`}
                          style={{ width: `${Math.max(4, barWidth)}%` }}
                        />
                      </div>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {item.detail}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
