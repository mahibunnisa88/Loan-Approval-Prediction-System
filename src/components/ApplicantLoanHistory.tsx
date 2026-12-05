import React, { useMemo, useState } from 'react';
import { APPLICANTS } from '../data/underwritingData';
import { DecisionStatus, LoanApplicationRecord, PortalRoute } from '../types/underwriting';

interface ApplicantLoanHistoryProps {
  applications: LoanApplicationRecord[];
  onNavigate: (route: PortalRoute) => void;
}

export const ApplicantLoanHistory: React.FC<ApplicantLoanHistoryProps> = ({
  applications,
  onNavigate,
}) => {
  // Include any custom applicants added during the session
  const allCustomers = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; city: string; memberSince: string; primarySegment: string }
    >();
    APPLICANTS.forEach((a) => map.set(a.id, a));
    applications.forEach((rec) => {
      if (!map.has(rec.applicantId)) {
        map.set(rec.applicantId, {
          id: rec.applicantId,
          name: rec.applicantName,
          city: `${rec.fields.propertyArea} Market`,
          memberSince: '2026',
          primarySegment: rec.fields.selfEmployed ? 'Self-Employed' : 'Salaried',
        });
      }
    });
    return Array.from(map.values());
  }, [applications]);

  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(allCustomers[0]?.id ?? '');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'All' | DecisionStatus>('All');

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allCustomers;
    return allCustomers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.primarySegment.toLowerCase().includes(q)
    );
  }, [allCustomers, searchQuery]);

  const activeCustomer =
    allCustomers.find((c) => c.id === selectedCustomerId) ?? allCustomers[0];

  const customerApplications = useMemo(() => {
    return applications
      .filter((a) => a.applicantId === activeCustomer?.id)
      .sort((a, b) => b.submittedDate.localeCompare(a.submittedDate));
  }, [applications, activeCustomer]);

  const visibleApplications = useMemo(() => {
    if (statusFilter === 'All') return customerApplications;
    return customerApplications.filter((a) => a.decision === statusFilter);
  }, [customerApplications, statusFilter]);

  const totalApprovedVolume = customerApplications
    .filter((a) => a.decision === 'Approved')
    .reduce((sum, a) => sum + a.fields.loanAmount, 0);

  const maxLoanAmount = Math.max(
    100000,
    ...customerApplications.map((a) => a.fields.loanAmount)
  );

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Header */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-light-primary">
            Customer Underwriting File · Credit History Log
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
            Applicant Loan History
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
            Select a customer to inspect every past approved, rejected, or pending loan application,
            with probability bar graphs and full underwriter decision notes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('eligibility')}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm min-h-10 rounded bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap shrink-0 hover:bg-light-primary-container transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add_circle
          </span>
          <span>New Eligibility Check</span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Customer Selector Rail */}
        <aside className="lg:col-span-4 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="customer-search" className="font-label text-label-md text-light-on-surface">
              Select Customer ({filteredCustomers.length})
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="customer-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search customer or city..."
                className="w-full min-h-10 rounded border border-light-outline bg-light-surface-container-low pl-9 pr-gutter-md py-gutter-xs font-body text-body-md text-light-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs max-h-[540px] overflow-y-auto">
            {filteredCustomers.length === 0 ? (
              <div className="p-gutter-md rounded bg-light-surface-container-low text-center font-body text-body-sm text-light-on-surface-variant">
                No customers match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredCustomers.map((customer) => {
                const count = applications.filter((a) => a.applicantId === customer.id).length;
                const isSelected = customer.id === activeCustomer?.id;
                return (
                  <button
                    key={customer.id}
                    type="button"
                    onClick={() => setSelectedCustomerId(customer.id)}
                    className={`w-full text-left rounded p-gutter-md border transition-colors duration-state-change ${
                      isSelected
                        ? 'bg-light-surface-variant border-light-primary'
                        : 'bg-light-surface-container-low border-light-outline-variant hover:bg-light-surface-container'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="font-label text-label-lg text-light-on-surface">
                        {customer.name}
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                        {count} {count === 1 ? 'file' : 'files'}
                      </span>
                    </div>
                    <div className="font-body text-body-sm text-light-on-surface-variant mt-1">
                      {customer.city} · {customer.primarySegment}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Selected Customer Details & Charts */}
        <section className="lg:col-span-8 flex flex-col gap-gutter-lg">
          {activeCustomer && (
            <>
              {/* Customer Summary & KPI Bar */}
              <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                  <div>
                    <h2 className="font-headline text-headline-md text-light-on-surface">
                      {activeCustomer.name}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {activeCustomer.city} · {activeCustomer.primarySegment} · Member since{' '}
                      {activeCustomer.memberSince}
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-md">
                    <div className="text-right">
                      <span className="block font-body text-body-sm text-light-on-surface-variant">
                        Approved Principal
                      </span>
                      <span className="font-mono text-mono-lg text-success tabular-nums">
                        ${totalApprovedVolume.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Probability & Loan Amount Bar Charts */}
                {customerApplications.length > 0 && (
                  <div className="pt-gutter-md border-t border-light-outline-variant grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                    {/* Bar Chart 1: Model Approval Probability (%) */}
                    <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-md text-light-on-surface">
                          Approval Probability by Case
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          0–100%
                        </span>
                      </div>
                      <div className="flex flex-col gap-gutter-sm mt-1">
                        {customerApplications.map((rec) => {
                          const barColor =
                            rec.decision === 'Approved'
                              ? 'bg-success'
                              : rec.decision === 'Rejected'
                              ? 'bg-light-error'
                              : 'bg-warning';
                          return (
                            <div key={rec.id} className="flex flex-col gap-1">
                              <div className="flex items-center justify-between text-body-sm">
                                <span className="font-mono text-mono-sm text-light-on-surface">
                                  {rec.caseNumber} ({rec.monthLabel})
                                </span>
                                <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                                  {rec.approvalProbability}% · {rec.decision}
                                </span>
                              </div>
                              <div className="w-full h-3 rounded bg-light-surface-container-high overflow-hidden">
                                <div
                                  className={`h-full ${barColor} transition-all duration-meter-update ease-meter-update`}
                                  style={{ width: `${rec.approvalProbability}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Bar Chart 2: Requested Loan Principal */}
                    <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-md flex flex-col gap-gutter-sm">
                      <div className="flex items-center justify-between">
                        <span className="font-label text-label-md text-light-on-surface">
                          Loan Amount Requested
                        </span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          USD
                        </span>
                      </div>
                      <div className="flex flex-col gap-gutter-sm mt-1">
                        {customerApplications.map((rec) => {
                          const widthPct = Math.round(
                            (rec.fields.loanAmount / maxLoanAmount) * 100
                          );
                          return (
                            <div key={rec.id} className="flex flex-col gap-1">
                              <div className="flex items-center justify-between text-body-sm">
                                <span className="font-body text-body-sm text-light-on-surface truncate max-w-[180px]">
                                  {rec.purpose}
                                </span>
                                <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                                  ${rec.fields.loanAmount.toLocaleString()}
                                </span>
                              </div>
                              <div className="w-full h-3 rounded bg-light-surface-container-high overflow-hidden">
                                <div
                                  className="h-full bg-light-primary transition-all duration-meter-update ease-meter-update"
                                  style={{ width: `${Math.max(6, widthPct)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Filter Bar + Decision Records */}
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h3 className="font-headline text-headline-sm text-light-on-surface">
                  Application Decision Log ({visibleApplications.length})
                </h3>
                <div className="flex items-center gap-1 p-1 rounded bg-light-surface-container border border-light-outline-variant">
                  {(['All', 'Approved', 'Rejected', 'Pending Review'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`px-gutter-md py-1 rounded font-label text-label-md whitespace-nowrap transition-colors ${
                        statusFilter === status
                          ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {visibleApplications.length === 0 ? (
                <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
                  <span className="font-title text-title-md text-light-on-surface">
                    No {statusFilter === 'All' ? '' : statusFilter.toLowerCase()} applications found
                  </span>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Adjust the status filter above or evaluate a new application for{' '}
                    {activeCustomer.name}.
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-gutter-md">
                  {visibleApplications.map((rec) => {
                    const badgeStyle =
                      rec.decision === 'Approved'
                        ? 'bg-success-container text-on-success-container'
                        : rec.decision === 'Rejected'
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-warning-container text-on-warning-container';
                    return (
                      <article
                        key={rec.id}
                        className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                          <div className="flex flex-wrap items-center gap-gutter-sm">
                            <span className="font-mono text-mono-md text-light-primary">
                              {rec.caseNumber}
                            </span>
                            <span className="text-light-outline-variant" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-title text-title-md text-light-on-surface">
                              {rec.purpose}
                            </span>
                            <span className="text-light-outline-variant" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                              {rec.submittedDate}
                            </span>
                          </div>

                          <span
                            className={`inline-flex items-center gap-1 px-gutter-md py-1 rounded-full font-label text-label-md whitespace-nowrap ${badgeStyle}`}
                          >
                            {rec.decision}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm bg-light-surface-container-low rounded p-gutter-md border border-light-outline-variant">
                          <div>
                            <span className="block font-body text-body-sm text-light-on-surface-variant">
                              Requested Amount
                            </span>
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                              ${rec.fields.loanAmount.toLocaleString()}
                            </span>
                          </div>
                          <div>
                            <span className="block font-body text-body-sm text-light-on-surface-variant">
                              Household Income
                            </span>
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                              $
                              {(
                                rec.fields.applicantIncome + rec.fields.coapplicantIncome
                              ).toLocaleString()}
                              /mo
                            </span>
                          </div>
                          <div>
                            <span className="block font-body text-body-sm text-light-on-surface-variant">
                              Term &amp; Area
                            </span>
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                              {rec.fields.loanTermMonths}m · {rec.fields.propertyArea}
                            </span>
                          </div>
                          <div>
                            <span className="block font-body text-body-sm text-light-on-surface-variant">
                              RF Score &amp; Credit
                            </span>
                            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                              {rec.approvalProbability}% · CH={rec.fields.creditHistory}
                            </span>
                          </div>
                        </div>

                        <div className="pt-gutter-sm border-t border-light-outline-variant flex flex-col gap-1">
                          <div className="flex items-center justify-between text-body-sm text-light-on-surface-variant">
                            <span className="font-label text-label-md text-light-on-surface">
                              Underwriter Decision Note
                            </span>
                            <span>Reviewed by {rec.underwriterName}</span>
                          </div>
                          <p className="font-body text-body-md text-light-on-surface-variant">
                            {rec.decisionNotes}
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
};
