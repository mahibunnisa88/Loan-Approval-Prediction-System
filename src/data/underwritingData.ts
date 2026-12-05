import {
  ApplicantSummary,
  DecisionStatus,
  FactorContribution,
  LoanApplicationRecord,
  LoanIntakeFields,
  PredictionReport,
  UnderwriterProfile,
} from '../types/underwriting';

export const UNDERWRITERS: UnderwriterProfile[] = [
  {
    id: 'uw-priya',
    employeeCode: 'MNB-4082',
    name: 'Priya Nair',
    role: 'Senior Underwriter',
    branch: 'Central Credit Desk',
    email: 'priya.nair@meridianbank.internal',
    shiftStart: '08:30 AM',
  },
  {
    id: 'uw-marcus',
    employeeCode: 'MNB-3914',
    name: 'Marcus Vance',
    role: 'Lead Risk Analyst',
    branch: 'Metro Retail Lending',
    email: 'marcus.vance@meridianbank.internal',
    shiftStart: '08:00 AM',
  },
  {
    id: 'uw-elena',
    employeeCode: 'MNB-4150',
    name: 'Elena Rostova',
    role: 'Retail Underwriter II',
    branch: 'Regional Desk North',
    email: 'elena.rostova@meridianbank.internal',
    shiftStart: '09:00 AM',
  },
  {
    id: 'uw-david',
    employeeCode: 'MNB-3729',
    name: 'David Chen',
    role: 'Senior Credit Officer',
    branch: 'Central Credit Desk',
    email: 'david.chen@meridianbank.internal',
    shiftStart: '08:15 AM',
  },
];

export const APPLICANTS: ApplicantSummary[] = [
  {
    id: 'app-101',
    name: 'Aarav Mehta',
    city: 'Seattle, WA',
    memberSince: '2021',
    primarySegment: 'Salaried Technology',
  },
  {
    id: 'app-102',
    name: 'Claire Bennett',
    city: 'Austin, TX',
    memberSince: '2019',
    primarySegment: 'Healthcare Practice',
  },
  {
    id: 'app-103',
    name: 'Mateo Alvarez',
    city: 'Denver, CO',
    memberSince: '2023',
    primarySegment: 'Small Business Owner',
  },
  {
    id: 'app-104',
    name: 'Hannah Lindqvist',
    city: 'Minneapolis, MN',
    memberSince: '2020',
    primarySegment: 'Public Sector',
  },
  {
    id: 'app-105',
    name: 'Devon Brooks',
    city: 'Charlotte, NC',
    memberSince: '2022',
    primarySegment: 'Manufacturing Operations',
  },
  {
    id: 'app-106',
    name: 'Nadia Kowalski',
    city: 'Chicago, IL',
    memberSince: '2018',
    primarySegment: 'Financial Advisory',
  },
];

export function evaluateLoanEligibility(fields: LoanIntakeFields): PredictionReport {
  const totalMonthlyIncome = Math.max(1, fields.applicantIncome + fields.coapplicantIncome);
  const annualIncome = totalMonthlyIncome * 12;

  // Standard 6.75% APR amortized monthly payment estimate
  const monthlyRate = 0.0675 / 12;
  const n = Math.max(12, fields.loanTermMonths);
  const factor = Math.pow(1 + monthlyRate, n);
  const monthlyInstallment = Math.round(
    (fields.loanAmount * (monthlyRate * factor)) / (factor - 1)
  );

  const dtiPercent = Number(((monthlyInstallment / totalMonthlyIncome) * 100).toFixed(1));
  const ltiRatio = Number((fields.loanAmount / annualIncome).toFixed(2));

  // Random Forest v2.4 calibrated feature contributions
  const creditContribution = fields.creditHistory === 1 ? 34 : -38;

  let dtiContribution = 0;
  if (dtiPercent <= 24) dtiContribution = 22;
  else if (dtiPercent <= 34) dtiContribution = 14;
  else if (dtiPercent <= 43) dtiContribution = 2;
  else if (dtiPercent <= 52) dtiContribution = -14;
  else dtiContribution = -26;

  let ltiContribution = 0;
  if (ltiRatio <= 2.5) ltiContribution = 12;
  else if (ltiRatio <= 4.0) ltiContribution = 6;
  else if (ltiRatio <= 5.5) ltiContribution = -6;
  else ltiContribution = -15;

  const propertyContribution =
    fields.propertyArea === 'Semiurban' ? 9 : fields.propertyArea === 'Urban' ? 5 : -3;

  let stabilityContribution = 0;
  stabilityContribution += fields.education === 'Graduate' ? 5 : -2;
  stabilityContribution += fields.selfEmployed ? -4 : 4;
  stabilityContribution += fields.married ? 3 : 0;
  if (fields.dependents === '3+') stabilityContribution -= 3;

  let bufferContribution = 0;
  if (fields.coapplicantIncome > 0) bufferContribution += 6;
  if (fields.loanTermMonths >= 240 && dtiPercent < 40) bufferContribution += 4;
  else if (fields.loanTermMonths < 120 && dtiPercent > 38) bufferContribution -= 5;

  const baseScore = 44;
  const rawProb =
    baseScore +
    creditContribution +
    dtiContribution +
    ltiContribution +
    propertyContribution +
    stabilityContribution +
    bufferContribution;

  const approvalProbability = Math.max(6, Math.min(97, Math.round(rawProb)));
  const rejectionProbability = 100 - approvalProbability;

  let recommendedDecision: DecisionStatus = 'Pending Review';
  if (approvalProbability >= 68) {
    recommendedDecision = 'Approved';
  } else if (approvalProbability < 46) {
    recommendedDecision = 'Rejected';
  }

  const factorContributions: FactorContribution[] = [
    {
      factor: 'Credit History Compliance',
      impactScore: creditContribution,
      detail:
        fields.creditHistory === 1
          ? 'Clean repayment record within policy guidelines'
          : 'Prior delinquency or unverified credit bureau file',
    },
    {
      factor: 'Debt-to-Income Serviceability',
      impactScore: dtiContribution,
      detail: `${dtiPercent}% estimated payment-to-income ratio`,
    },
    {
      factor: 'Loan-to-Income Multiple',
      impactScore: ltiContribution,
      detail: `${ltiRatio}x requested principal to gross annual income`,
    },
    {
      factor: 'Collateral Property Area',
      impactScore: propertyContribution,
      detail: `${fields.propertyArea} collateral liquidity tier`,
    },
    {
      factor: 'Employment & Household Profile',
      impactScore: stabilityContribution,
      detail: `${fields.education} · ${fields.selfEmployed ? 'Self-Employed' : 'Salaried'} · ${fields.dependents} dep.`,
    },
    {
      factor: 'Co-Applicant & Term Cushion',
      impactScore: bufferContribution,
      detail:
        fields.coapplicantIncome > 0
          ? `$${fields.coapplicantIncome.toLocaleString()}/mo co-applicant support · ${fields.loanTermMonths} mo`
          : `Single borrower · ${fields.loanTermMonths} mo amortization`,
    },
  ];

  return {
    approvalProbability,
    rejectionProbability,
    recommendedDecision,
    dtiPercent,
    ltiRatio,
    monthlyInstallment,
    totalMonthlyIncome,
    factorContributions,
  };
}

export const INITIAL_APPLICATIONS: LoanApplicationRecord[] = [
  {
    id: 'rec-2026-0891',
    caseNumber: 'LN-2026-0891',
    applicantId: 'app-101',
    applicantName: 'Aarav Mehta',
    submittedDate: '2026-12-04',
    monthKey: '2026-12',
    monthLabel: 'Dec 2026',
    purpose: 'Primary Residence Mortgage Refinance',
    fields: {
      gender: 'Male',
      married: true,
      dependents: '1',
      education: 'Graduate',
      selfEmployed: false,
      applicantIncome: 9400,
      coapplicantIncome: 3800,
      loanAmount: 310000,
      loanTermMonths: 360,
      creditHistory: 1,
      propertyArea: 'Semiurban',
    },
    approvalProbability: 91,
    decision: 'Approved',
    underwriterId: 'uw-priya',
    underwriterName: 'Priya Nair',
    decisionNotes:
      'Strong combined household cash flow ($13,200/mo) with 15.2% estimated DTI and verified 785 bureau score. Approved at standard prime tier.',
  },
  {
    id: 'rec-2026-0884',
    caseNumber: 'LN-2026-0884',
    applicantId: 'app-102',
    applicantName: 'Claire Bennett',
    submittedDate: '2026-12-04',
    monthKey: '2026-12',
    monthLabel: 'Dec 2026',
    purpose: 'Equipment & Clinic Expansion Loan',
    fields: {
      gender: 'Female',
      married: true,
      dependents: '2',
      education: 'Graduate',
      selfEmployed: true,
      applicantIncome: 11200,
      coapplicantIncome: 2100,
      loanAmount: 245000,
      loanTermMonths: 180,
      creditHistory: 1,
      propertyArea: 'Urban',
    },
    approvalProbability: 83,
    decision: 'Approved',
    underwriterId: 'uw-priya',
    underwriterName: 'Priya Nair',
    decisionNotes:
      'Self-employed clinic partner with 4 years of audited Schedule C filings. Co-applicant income offsets equipment amortization schedule.',
  },
  {
    id: 'rec-2026-0879',
    caseNumber: 'LN-2026-0879',
    applicantId: 'app-103',
    applicantName: 'Mateo Alvarez',
    submittedDate: '2026-12-03',
    monthKey: '2026-12',
    monthLabel: 'Dec 2026',
    purpose: 'Commercial Bridge Credit',
    fields: {
      gender: 'Male',
      married: false,
      dependents: '2',
      education: 'Not Graduate',
      selfEmployed: true,
      applicantIncome: 4600,
      coapplicantIncome: 0,
      loanAmount: 195000,
      loanTermMonths: 120,
      creditHistory: 0,
      propertyArea: 'Rural',
    },
    approvalProbability: 14,
    decision: 'Rejected',
    underwriterId: 'uw-priya',
    underwriterName: 'Priya Nair',
    decisionNotes:
      'Declined due to 2025 revolving credit delinquency (Credit History = 0) and 48.6% estimated DTI without secondary collateral.',
  },
  {
    id: 'rec-2026-0872',
    caseNumber: 'LN-2026-0872',
    applicantId: 'app-104',
    applicantName: 'Hannah Lindqvist',
    submittedDate: '2026-12-02',
    monthKey: '2026-12',
    monthLabel: 'Dec 2026',
    purpose: 'Home Equity Consolidation',
    fields: {
      gender: 'Female',
      married: true,
      dependents: '0',
      education: 'Graduate',
      selfEmployed: false,
      applicantIncome: 6200,
      coapplicantIncome: 1900,
      loanAmount: 185000,
      loanTermMonths: 240,
      creditHistory: 1,
      propertyArea: 'Urban',
    },
    approvalProbability: 64,
    decision: 'Pending Review',
    underwriterId: 'uw-priya',
    underwriterName: 'Priya Nair',
    decisionNotes:
      'Borderline reserve liquidity post-closing; awaiting updated 60-day depository bank statement before final sign-off.',
  },
  {
    id: 'rec-2026-0850',
    caseNumber: 'LN-2026-0850',
    applicantId: 'app-105',
    applicantName: 'Devon Brooks',
    submittedDate: '2026-11-26',
    monthKey: '2026-11',
    monthLabel: 'Nov 2026',
    purpose: 'Residential Purchase Loan',
    fields: {
      gender: 'Male',
      married: false,
      dependents: '1',
      education: 'Graduate',
      selfEmployed: false,
      applicantIncome: 5800,
      coapplicantIncome: 0,
      loanAmount: 260000,
      loanTermMonths: 360,
      creditHistory: 1,
      propertyArea: 'Semiurban',
    },
    approvalProbability: 74,
    decision: 'Approved',
    underwriterId: 'uw-marcus',
    underwriterName: 'Marcus Vance',
    decisionNotes:
      'Single borrower within 30% DTI threshold; verified 6 years continuous employment in operations management.',
  },
  {
    id: 'rec-2026-0833',
    caseNumber: 'LN-2026-0833',
    applicantId: 'app-101',
    applicantName: 'Aarav Mehta',
    submittedDate: '2026-11-18',
    monthKey: '2026-11',
    monthLabel: 'Nov 2026',
    purpose: 'Unsecured Personal Credit Line',
    fields: {
      gender: 'Male',
      married: true,
      dependents: '1',
      education: 'Graduate',
      selfEmployed: false,
      applicantIncome: 9200,
      coapplicantIncome: 3600,
      loanAmount: 42000,
      loanTermMonths: 60,
      creditHistory: 1,
      propertyArea: 'Semiurban',
    },
    approvalProbability: 94,
    decision: 'Approved',
    underwriterId: 'uw-david',
    underwriterName: 'David Chen',
    decisionNotes:
      'Low principal-to-income ratio (0.27x annual) and spotless Meridian checking tenure. Auto-qualified with senior review.',
  },
  {
    id: 'rec-2026-0811',
    caseNumber: 'LN-2026-0811',
    applicantId: 'app-106',
    applicantName: 'Nadia Kowalski',
    submittedDate: '2026-11-09',
    monthKey: '2026-11',
    monthLabel: 'Nov 2026',
    purpose: 'Investment Condo Mortgage',
    fields: {
      gender: 'Female',
      married: false,
      dependents: '0',
      education: 'Graduate',
      selfEmployed: false,
      applicantIncome: 10500,
      coapplicantIncome: 0,
      loanAmount: 420000,
      loanTermMonths: 360,
      creditHistory: 1,
      propertyArea: 'Urban',
    },
    approvalProbability: 78,
    decision: 'Approved',
    underwriterId: 'uw-elena',
    underwriterName: 'Elena Rostova',
    decisionNotes:
      'Verified liquid reserves covering 18 months PITI; urban collateral appraisal came in 4% above contract price.',
  },
  {
    id: 'rec-2026-0794',
    caseNumber: 'LN-2026-0794',
    applicantId: 'app-102',
    applicantName: 'Claire Bennett',
    submittedDate: '2026-10-24',
    monthKey: '2026-10',
    monthLabel: 'Oct 2026',
    purpose: 'Working Capital Term Facility',
    fields: {
      gender: 'Female',
      married: true,
      dependents: '2',
      education: 'Graduate',
      selfEmployed: true,
      applicantIncome: 9800,
      coapplicantIncome: 2000,
      loanAmount: 140000,
      loanTermMonths: 120,
      creditHistory: 1,
      propertyArea: 'Urban',
    },
    approvalProbability: 81,
    decision: 'Approved',
    underwriterId: 'uw-priya',
    underwriterName: 'Priya Nair',
    decisionNotes:
      'Approved on strong practice receivables and zero prior delinquencies.',
  },
  {
    id: 'rec-2026-0765',
    caseNumber: 'LN-2026-0765',
    applicantId: 'app-103',
    applicantName: 'Mateo Alvarez',
    submittedDate: '2026-10-12',
    monthKey: '2026-10',
    monthLabel: 'Oct 2026',
    purpose: 'Fleet Vehicle Acquisition',
    fields: {
      gender: 'Male',
      married: false,
      dependents: '2',
      education: 'Not Graduate',
      selfEmployed: true,
      applicantIncome: 4400,
      coapplicantIncome: 1200,
      loanAmount: 88000,
      loanTermMonths: 84,
      creditHistory: 0,
      propertyArea: 'Rural',
    },
    approvalProbability: 28,
    decision: 'Rejected',
    underwriterId: 'uw-marcus',
    underwriterName: 'Marcus Vance',
    decisionNotes:
      'Unresolved 60-day past due trade line reported in Q3 bureau pull. Advised reapplication after 6 months on-time history.',
  },
  {
    id: 'rec-2026-0741',
    caseNumber: 'LN-2026-0741',
    applicantId: 'app-105',
    applicantName: 'Devon Brooks',
    submittedDate: '2026-09-28',
    monthKey: '2026-09',
    monthLabel: 'Sep 2026',
    purpose: 'Auto & Personal Debt Consolidation',
    fields: {
      gender: 'Male',
      married: false,
      dependents: '1',
      education: 'Graduate',
      selfEmployed: false,
      applicantIncome: 5400,
      coapplicantIncome: 0,
      loanAmount: 165000,
      loanTermMonths: 180,
      creditHistory: 0,
      propertyArea: 'Rural',
    },
    approvalProbability: 22,
    decision: 'Rejected',
    underwriterId: 'uw-priya',
    underwriterName: 'Priya Nair',
    decisionNotes:
      'Prior medical collection account remained open at underwriting cutoff and rural collateral valuation did not meet LTV cap.',
  },
  {
    id: 'rec-2026-0718',
    caseNumber: 'LN-2026-0718',
    applicantId: 'app-104',
    applicantName: 'Hannah Lindqvist',
    submittedDate: '2026-09-14',
    monthKey: '2026-09',
    monthLabel: 'Sep 2026',
    purpose: 'First-Time Buyer Mortgage',
    fields: {
      gender: 'Female',
      married: true,
      dependents: '0',
      education: 'Graduate',
      selfEmployed: false,
      applicantIncome: 5900,
      coapplicantIncome: 1850,
      loanAmount: 225000,
      loanTermMonths: 360,
      creditHistory: 1,
      propertyArea: 'Semiurban',
    },
    approvalProbability: 89,
    decision: 'Approved',
    underwriterId: 'uw-david',
    underwriterName: 'David Chen',
    decisionNotes:
      'Clean dual-income government employee profile; 19% housing DTI and full 20% down payment verified.',
  },
  {
    id: 'rec-2026-0692',
    caseNumber: 'LN-2026-0692',
    applicantId: 'app-106',
    applicantName: 'Nadia Kowalski',
    submittedDate: '2026-08-21',
    monthKey: '2026-08',
    monthLabel: 'Aug 2026',
    purpose: 'Bridge Equity Line',
    fields: {
      gender: 'Female',
      married: false,
      dependents: '0',
      education: 'Graduate',
      selfEmployed: false,
      applicantIncome: 10200,
      coapplicantIncome: 0,
      loanAmount: 115000,
      loanTermMonths: 120,
      creditHistory: 1,
      propertyArea: 'Urban',
    },
    approvalProbability: 87,
    decision: 'Approved',
    underwriterId: 'uw-priya',
    underwriterName: 'Priya Nair',
    decisionNotes:
      'Approved cleanly; verified brokerage liquidity and sub-14% debt service ratio.',
  },
  {
    id: 'rec-2026-0665',
    caseNumber: 'LN-2026-0665',
    applicantId: 'app-101',
    applicantName: 'Aarav Mehta',
    submittedDate: '2026-07-19',
    monthKey: '2026-07',
    monthLabel: 'Jul 2026',
    purpose: 'Home Renovation Term Loan',
    fields: {
      gender: 'Male',
      married: true,
      dependents: '1',
      education: 'Graduate',
      selfEmployed: false,
      applicantIncome: 8800,
      coapplicantIncome: 3400,
      loanAmount: 95000,
      loanTermMonths: 120,
      creditHistory: 1,
      propertyArea: 'Semiurban',
    },
    approvalProbability: 88,
    decision: 'Approved',
    underwriterId: 'uw-elena',
    underwriterName: 'Elena Rostova',
    decisionNotes:
      'Contractor draw schedule validated; strong equity cushion and combined household surplus.',
  },
  {
    id: 'rec-2026-0640',
    caseNumber: 'LN-2026-0640',
    applicantId: 'app-102',
    applicantName: 'Claire Bennett',
    submittedDate: '2026-07-08',
    monthKey: '2026-07',
    monthLabel: 'Jul 2026',
    purpose: 'Commercial Leasehold Improvement',
    fields: {
      gender: 'Female',
      married: true,
      dependents: '2',
      education: 'Graduate',
      selfEmployed: true,
      applicantIncome: 8400,
      coapplicantIncome: 1600,
      loanAmount: 310000,
      loanTermMonths: 120,
      creditHistory: 1,
      propertyArea: 'Urban',
    },
    approvalProbability: 43,
    decision: 'Rejected',
    underwriterId: 'uw-priya',
    underwriterName: 'Priya Nair',
    decisionNotes:
      'Requested 120-month amortization drove projected DTI above 36% ceiling for leasehold improvements without real estate lien.',
  },
];
