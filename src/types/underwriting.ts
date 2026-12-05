export type PortalRoute =
  | 'home'
  | 'eligibility'
  | 'applicant-history'
  | 'employee-history'
  | 'model-lab';

export type DecisionStatus = 'Approved' | 'Rejected' | 'Pending Review';

export type PropertyArea = 'Urban' | 'Semiurban' | 'Rural';
export type EducationLevel = 'Graduate' | 'Not Graduate';
export type DependentsCount = '0' | '1' | '2' | '3+';
export type GenderOption = 'Female' | 'Male' | 'Non-Binary';

export interface UnderwriterProfile {
  id: string;
  employeeCode: string;
  name: string;
  role: string;
  branch: string;
  email: string;
  shiftStart: string;
}

export interface LoanIntakeFields {
  gender: GenderOption;
  married: boolean;
  dependents: DependentsCount;
  education: EducationLevel;
  selfEmployed: boolean;
  applicantIncome: number; // monthly USD
  coapplicantIncome: number; // monthly USD
  loanAmount: number; // total principal USD
  loanTermMonths: number; // e.g., 120, 180, 240, 360
  creditHistory: 1 | 0; // 1 = meets credit guidelines, 0 = prior delinquency / missing
  propertyArea: PropertyArea;
}

export interface FactorContribution {
  factor: string;
  impactScore: number; // signed percentage points (-35 to +40)
  detail: string;
}

export interface PredictionReport {
  approvalProbability: number; // 0-100
  rejectionProbability: number; // 0-100
  recommendedDecision: DecisionStatus;
  dtiPercent: number;
  ltiRatio: number;
  monthlyInstallment: number;
  totalMonthlyIncome: number;
  factorContributions: FactorContribution[];
}

export interface LoanApplicationRecord {
  id: string;
  caseNumber: string;
  applicantId: string;
  applicantName: string;
  submittedDate: string; // YYYY-MM-DD
  monthKey: string; // e.g., "2026-12"
  monthLabel: string; // e.g., "Dec 2026"
  purpose: string;
  fields: LoanIntakeFields;
  approvalProbability: number;
  decision: DecisionStatus;
  underwriterId: string;
  underwriterName: string;
  decisionNotes: string;
}

export interface ApplicantSummary {
  id: string;
  name: string;
  city: string;
  memberSince: string;
  primarySegment: string;
}
