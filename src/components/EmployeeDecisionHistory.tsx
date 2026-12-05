import React, { useMemo, useState } from 'react';
import { UNDERWRITERS } from '../data/underwritingData';
import { DecisionStatus, LoanApplicationRecord, UnderwriterProfile } from '../types/underwriting';

interface EmployeeDecisionHistoryProps {
  currentUser: UnderwriterProfile;
  applications: LoanApplicationRecord[];
}

const MONTHS = [
  { key: '2026-07', label: 'Jul' },
  { key: '2026-08', label: 'Aug' },
  { key: '2026-09', label: 'Sep' },
  { key: '2026-10', label: 'Oct' },
  { key: '2026-11', label: 'Nov' },
  { key: '2026-12', label: 'Dec' },
];

export const EmployeeDecisionHistory: React.FC<EmployeeDecisionHistoryProps> = ({
  currentUser,
  applications,
}) => {
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>(currentUser.id);
  const [chartMetric, setChartMetric] = useState<'count' | 'volume'>('count');
  const [statusFilter, setStatusFilter] = useState<'All' | DecisionStatus>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const selectedEmployee =
    UNDERWRITERS.find((u) => u.id === selectedEmployeeId) ?? UNDERWRITERS[0];

  const employeeFiles = useMemo(() => {
    return applications
      .filter((a) => a.underwriterId === selectedEmployee.id)
      .sort((a, b) => b.submittedDate.localeCompare(a.submittedDate));
  }, [applications, selectedEmployee.id]);

  const approvedFiles = employeeFiles.filter((a) => a.decision === 'Approved');
  const rejectedFiles = employeeFiles.filter((a) => a.decision === 'Rejected');
  const pendingFiles = employeeFiles.filter((a) => a.decision === 'Pending Review');
  const decidedCount = approvedFiles.length + rejectedFiles.length;
  const approvalRate =
    decidedCount > 0 ? ((approvedFiles.length / decidedCount) * 100).toFixed(1) : '0.0';
  const totalVolume = employeeFiles.reduce((sum, a) => sum + a.fields.loanAmount, 0);

  const monthlyStats = useMemo(() => {
    return MONTHS.map((m) => {
      const files = employeeFiles.filter((f) => f.monthKey === m.key);
      const approved = files.filter((f) => f.decision === 'Approved');
      const rejected = files.filter((f) => f.decision === 'Rejected');
      const pending = files.filter((f) => f.decision === 'Pending Review');
      return {
        ...m,
        approvedCount: approved.length,
        rejectedCount: rejected.length,
        pendingCount: pending.length,
        approvedVolK: Math.round(approved.reduce((s, f) => s + f.fields.loanAmount, 0) / 1000),
        rejectedVolK: Math.round(rejected.reduce((s, f) => s + f.fields.loanAmount, 0) / 1000),
      };
    });
  }, [employeeFiles]);

  const maxChartVal = useMemo(() => {
    if (chartMetric === 'count') {
      return Math.max(
        4,
        ...monthlyStats.map((m) => m.approvedCount + m.rejectedCount + m.pendingCount)
      );
    }
    return Math.max(200, ...monthlyStats.map((m) => m.approvedVolK + m.rejectedVolK));
  }, [monthlyStats, chartMetric]);

  const visibleRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return employeeFiles.filter((f) => {
      if (statusFilter !== 'All' && f.decision !== statusFilter) return false;
      if (!q) return true;
      return (
        f.caseNumber.toLowerCase().includes(q) ||
        f.applicantName.toLowerCase().includes(q) ||
        f.purpose.toLowerCase().includes(q) ||
        f.decisionNotes.toLowerCase().includes(q)
      );
    });
  }, [employeeFiles, statusFilter, searchQuery]);

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Header */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-primary">
              Staff Audit Log · Underwriter Decision Accountability
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              Employee Decision History
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose">
              Audit every loan application approved, rejected, or flagged by an individual bank
              underwriter, with monthly bar charts and recorded decision rationale.
            </p>
          </div>
        </div>

        {/* Underwriter Selector Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm pt-gutter-md border-t border-light-outline-variant">
          {UNDERWRITERS.map((uw) => {
            const count = applications.filter((a) => a.underwriterId === uw.id).length;
            const isSelected = uw.id === selectedEmployee.id;
            return (
              <button
                key={uw.id}
                type="button"
                onClick={() => setSelectedEmployeeId(uw.id)}
                className={`text-left rounded p-gutter-md border transition-colors duration-state-change ${
                  isSelected
                    ? 'bg-light-primary text-light-on-primary border-light-primary'
                    : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container'
                }`}
              >
                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-label text-label-lg">{uw.name}</span>
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      isSelected ? 'text-light-on-primary-container' : 'text-light-primary'
                    }`}
                  >
                    {count} files
                  </span>
                </div>
                <span
                  className={`block font-body text-body-sm mt-1 ${
                    isSelected ? 'text-light-on-primary-container' : 'text-light-on-surface-variant'
                  }`}
                >
                  {uw.role} · {uw.employeeCode}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* KPI Row + Monthly Decision Bar Chart */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {selectedEmployee.name} — Monthly Underwriting Output
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {selectedEmployee.branch} · {selectedEmployee.email}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded bg-light-surface-container border border-light-outline-variant">
            <button
              type="button"
              onClick={() => setChartMetric('count')}
              className={`px-gutter-md py-1 rounded font-label text-label-md whitespace-nowrap transition-colors ${
                chartMetric === 'count'
                  ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Application Count
            </button>
            <button
              type="button"
              onClick={() => setChartMetric('volume')}
              className={`px-gutter-md py-1 rounded font-label text-label-md whitespace-nowrap transition-colors ${
                chartMetric === 'volume'
                  ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Loan Volume ($K)
            </button>
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md">
          <div className="rounded bg-light-surface-container-low p-gutter-md border border-light-outline-variant">
            <span className="block font-body text-body-sm text-light-on-surface-variant">
              Files Audited
            </span>
            <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
              {employeeFiles.length}
            </span>
          </div>
          <div className="rounded bg-light-surface-container-low p-gutter-md border border-light-outline-variant">
            <span className="block font-body text-body-sm text-light-on-surface-variant">
              Approval Rate
            </span>
            <span className="font-mono text-mono-lg text-success tabular-nums">
              {approvalRate}%
            </span>
          </div>
          <div className="rounded bg-light-surface-container-low p-gutter-md border border-light-outline-variant">
            <span className="block font-body text-body-sm text-light-on-surface-variant">
              Declined / Pending
            </span>
            <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
              {rejectedFiles.length} / {pendingFiles.length}
            </span>
          </div>
          <div className="rounded bg-light-surface-container-low p-gutter-md border border-light-outline-variant">
            <span className="block font-body text-body-sm text-light-on-surface-variant">
              Total Volume
            </span>
            <span className="font-mono text-mono-lg text-light-primary tabular-nums">
              ${(totalVolume / 1000).toFixed(0)}K
            </span>
          </div>
        </div>

        {/* Monthly Vertical Bar Chart */}
        <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-surface">
              2H 2026 Monthly Decisions ({chartMetric === 'count' ? 'Cases' : 'Volume $K'})
            </span>
            <div className="flex items-center gap-gutter-md font-body text-body-sm text-light-on-surface-variant">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-success inline-block" aria-hidden="true" />
                Approved
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-light-error inline-block" aria-hidden="true" />
                Rejected
              </span>
              {chartMetric === 'count' && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-warning inline-block" aria-hidden="true" />
                  Pending Review
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-6 gap-gutter-md items-end h-48 pt-gutter-md border-b border-light-outline-variant">
            {monthlyStats.map((m) => {
              const appVal = chartMetric === 'count' ? m.approvedCount : m.approvedVolK;
              const rejVal = chartMetric === 'count' ? m.rejectedCount : m.rejectedVolK;
              const penVal = chartMetric === 'count' ? m.pendingCount : 0;

              const appPct = Math.round((appVal / maxChartVal) * 100);
              const rejPct = Math.round((rejVal / maxChartVal) * 100);
              const penPct = Math.round((penVal / maxChartVal) * 100);

              return (
                <div key={m.key} className="h-full flex flex-col items-center justify-end gap-2">
                  <div className="w-full max-w-[68px] flex-1 flex items-end justify-center gap-1.5 pb-1">
                    <div className="flex-1 h-full flex flex-col justify-end items-center">
                      {appVal > 0 && (
                        <span className="font-mono text-mono-sm text-success tabular-nums mb-1">
                          {chartMetric === 'count' ? appVal : `${appVal}k`}
                        </span>
                      )}
                      <div
                        className="w-full rounded-t-sm bg-success transition-all duration-meter-update ease-meter-update"
                        style={{ height: `${appVal > 0 ? Math.max(8, appPct) : 2}%` }}
                        title={`Approved: ${appVal}`}
                      />
                    </div>

                    <div className="flex-1 h-full flex flex-col justify-end items-center">
                      {rejVal > 0 && (
                        <span className="font-mono text-mono-sm text-light-error tabular-nums mb-1">
                          {chartMetric === 'count' ? rejVal : `${rejVal}k`}
                        </span>
                      )}
                      <div
                        className="w-full rounded-t-sm bg-light-error transition-all duration-meter-update ease-meter-update"
                        style={{ height: `${rejVal > 0 ? Math.max(8, rejPct) : 2}%` }}
                        title={`Rejected: ${rejVal}`}
                      />
                    </div>

                    {chartMetric === 'count' && (
                      <div className="flex-1 h-full flex flex-col justify-end items-center">
                        {penVal > 0 && (
                          <span className="font-mono text-mono-sm text-warning tabular-nums mb-1">
                            {penVal}
                          </span>
                        )}
                        <div
                          className="w-full rounded-t-sm bg-warning transition-all duration-meter-update ease-meter-update"
                          style={{ height: `${penVal > 0 ? Math.max(8, penPct) : 2}%` }}
                          title={`Pending: ${penVal}`}
                        />
                      </div>
                    )}
                  </div>
                  <span className="font-label text-label-md text-light-on-surface-variant pb-1">
                    {m.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Audit Table */}
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <h3 className="font-headline text-headline-sm text-light-on-surface">
            Audited Loan Files ({visibleRows.length})
          </h3>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by case, applicant, note..."
              className="min-h-10 rounded border border-light-outline bg-light-surface-container-low px-gutter-md py-gutter-xs font-body text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
            />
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
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant text-light-on-surface-variant font-label text-label-md">
                <th className="py-gutter-sm pr-gutter-md whitespace-nowrap">Case #</th>
                <th className="py-gutter-sm pr-gutter-md whitespace-nowrap">Date</th>
                <th className="py-gutter-sm pr-gutter-md whitespace-nowrap">Applicant</th>
                <th className="py-gutter-sm pr-gutter-md whitespace-nowrap text-right">Amount</th>
                <th className="py-gutter-sm pr-gutter-md whitespace-nowrap text-right">RF Prob.</th>
                <th className="py-gutter-sm pr-gutter-md whitespace-nowrap">Decision</th>
                <th className="py-gutter-sm whitespace-nowrap">Recorded Rationale</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant font-body text-body-md">
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-gutter-xl text-center text-light-on-surface-variant">
                    No loan decisions match the current filter criteria.
                  </td>
                </tr>
              ) : (
                visibleRows.map((row) => {
                  const statusClass =
                    row.decision === 'Approved'
                      ? 'bg-success-container text-on-success-container'
                      : row.decision === 'Rejected'
                      ? 'bg-light-error-container text-light-on-error-container'
                      : 'bg-warning-container text-on-warning-container';
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-light-surface-container-low transition-colors"
                    >
                      <td className="py-gutter-md pr-gutter-md font-mono text-mono-sm text-light-primary whitespace-nowrap">
                        {row.caseNumber}
                      </td>
                      <td className="py-gutter-md pr-gutter-md font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap tabular-nums">
                        {row.submittedDate}
                      </td>
                      <td className="py-gutter-md pr-gutter-md whitespace-nowrap">
                        <div className="font-label text-label-md text-light-on-surface">
                          {row.applicantName}
                        </div>
                        <div className="font-body text-body-sm text-light-on-surface-variant">
                          {row.purpose}
                        </div>
                      </td>
                      <td className="py-gutter-md pr-gutter-md text-right font-mono text-mono-sm text-light-on-surface whitespace-nowrap tabular-nums">
                        ${row.fields.loanAmount.toLocaleString()}
                      </td>
                      <td className="py-gutter-md pr-gutter-md text-right font-mono text-mono-sm text-light-on-surface whitespace-nowrap tabular-nums">
                        {row.approvalProbability}%
                      </td>
                      <td className="py-gutter-md pr-gutter-md whitespace-nowrap">
                        <span
                          className={`inline-block px-gutter-md py-1 rounded-full font-label text-label-sm ${statusClass}`}
                        >
                          {row.decision}
                        </span>
                      </td>
                      <td className="py-gutter-md font-body text-body-sm text-light-on-surface-variant min-w-[260px]">
                        {row.decisionNotes}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
