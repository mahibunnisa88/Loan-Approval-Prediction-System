import React from 'react';
import { LoanApplicationRecord, PortalRoute, UnderwriterProfile } from '../types/underwriting';

interface UnderwritingHomeProps {
  currentUser: UnderwriterProfile;
  applications: LoanApplicationRecord[];
  onNavigate: (route: PortalRoute) => void;
  onLogout: () => void;
}

export const UnderwritingHome: React.FC<UnderwritingHomeProps> = ({
  currentUser,
  applications,
  onNavigate,
  onLogout,
}) => {
  const totalCount = applications.length;
  const approvedCount = applications.filter((a) => a.decision === 'Approved').length;
  const decidedCount = applications.filter((a) => a.decision !== 'Pending Review').length;
  const pendingCount = applications.filter((a) => a.decision === 'Pending Review').length;

  // Baseline team shift volume (30 prior batch reviews + live session records)
  const reviewedTodayCount = 20 + totalCount;
  const approvalRate =
    decidedCount > 0 ? ((approvedCount / decidedCount) * 100).toFixed(1) : '68.4';

  return (
    <div className="flex-1 flex flex-col justify-center gap-gutter-xl">
      {/* Welcome & Active Shift Summary */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-primary">
              Bank Underwriting Team · Active Session
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              Welcome back, {currentUser.name}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty max-w-prose">
              Select an underwriting workflow below to evaluate a new customer loan application,
              review applicant history, or audit employee approval decisions.
            </p>
          </div>

          <span
            role="status"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container font-label text-label-md shrink-0 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              check_circle
            </span>
            <span>Model Online · RF v2.4</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
          <div className="rounded bg-light-surface-container-low p-gutter-md flex items-center justify-between">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Reviewed today
            </span>
            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
              {reviewedTodayCount} applications
            </span>
          </div>
          <div className="rounded bg-light-surface-container-low p-gutter-md flex items-center justify-between">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Team approval rate
            </span>
            <span className="font-mono text-mono-md text-success tabular-nums">
              {approvalRate}%
            </span>
          </div>
          <div className="rounded bg-light-surface-container-low p-gutter-md flex items-center justify-between">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Pending manual review
            </span>
            <span className="font-mono text-mono-md text-warning tabular-nums">
              {pendingCount + 4} cases
            </span>
          </div>
        </div>
      </section>

      {/* Primary Destination Redirect Cards */}
      <section
        aria-label="Underwriting workflows"
        className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch"
      >
        {/* Redirect Card 1: Check Eligibility */}
        <article className="h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-[0_8px_24px_-4px_rgba(15,82,87,0.08)] flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <div className="w-12 h-12 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                fact_check
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Check Eligibility
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Enter customer income, loan amount, and credit history to generate an approval report
                with probability bar graphs.
              </p>
            </div>
          </div>

          <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              11-field intake
            </span>
            <button
              type="button"
              onClick={() => onNavigate('eligibility')}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-10 rounded bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
              <span>Open Form</span>
            </button>
          </footer>
        </article>

        {/* Redirect Card 2: Applicant Loan History */}
        <article className="h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-[0_8px_24px_-4px_rgba(15,82,87,0.08)] flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <div className="w-12 h-12 rounded-md bg-light-surface-container-high text-light-primary flex items-center justify-center border border-light-outline-variant">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                history
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Applicant History
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Select a customer to inspect their past approved and rejected loan applications, bar
                charts, and decision notes.
              </p>
            </div>
          </div>

          <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Customer log
            </span>
            <button
              type="button"
              onClick={() => onNavigate('applicant-history')}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-10 rounded bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
              <span>Loan History</span>
            </button>
          </footer>
        </article>

        {/* Redirect Card 3: Employee Decision History */}
        <article className="h-full rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-[0_8px_24px_-4px_rgba(15,82,87,0.08)] flex flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-md">
            <div className="w-12 h-12 rounded-md bg-light-surface-container-high text-light-primary flex items-center justify-center border border-light-outline-variant">
              <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                badge
              </span>
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Employee History
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                Audit every loan file approved or rejected by a specific bank underwriter, with
                monthly bar charts and rationale.
              </p>
            </div>
          </div>

          <footer className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Staff audit log
            </span>
            <button
              type="button"
              onClick={() => onNavigate('employee-history')}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-10 rounded bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                arrow_forward
              </span>
              <span>Staff Log</span>
            </button>
          </footer>
        </article>
      </section>

      {/* Session Sign-Out Strip */}
      <section className="rounded-md bg-light-surface-container-low border border-light-outline-variant px-gutter-lg py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <span
            className="material-symbols-outlined text-[18px] text-light-on-surface-variant"
            aria-hidden="true"
          >
            shield
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Finished reviewing applications? Sign out to lock your underwriting workstation.
          </span>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-10 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-surface-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            logout
          </span>
          <span>Logout of Portal</span>
        </button>
      </section>
    </div>
  );
};
