import React, { useState } from 'react';
import { UNDERWRITERS } from '../data/underwritingData';
import { UnderwriterProfile } from '../types/underwriting';

interface BankTeamLoginProps {
  onSignIn: (profile: UnderwriterProfile) => void;
  lastSignedOutUser?: UnderwriterProfile | null;
}

export const BankTeamLogin: React.FC<BankTeamLoginProps> = ({
  onSignIn,
  lastSignedOutUser,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    lastSignedOutUser?.id ?? UNDERWRITERS[0].id
  );
  const [passcode, setPasscode] = useState<string>('MNB-8420-AUTH');
  const [errorMessage, setErrorMessage] = useState<string>('');

  const selectedProfile =
    UNDERWRITERS.find((u) => u.id === selectedId) ?? UNDERWRITERS[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      setErrorMessage('Enter your underwriting terminal access code.');
      return;
    }
    setErrorMessage('');
    onSignIn(selectedProfile);
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Header matching portal aesthetic */}
      <header className="bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-10 h-10 rounded bg-light-surface-container-lowest text-light-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                account_balance
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-light-on-primary">
                Meridian Underwrite
              </span>
              <span className="font-body text-body-sm text-light-on-primary-container">
                Loan Approval Team Portal
              </span>
            </div>
          </div>

          <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded bg-light-primary-container border border-light-inverse-primary font-mono text-mono-sm text-light-on-primary">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              lock
            </span>
            <span>Workstation Locked</span>
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-page-margin py-gutter-xl flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          {/* Left Info Panel */}
          <section className="lg:col-span-5 rounded-md bg-light-primary text-light-on-primary p-gutter-xl flex flex-col justify-between gap-gutter-lg">
            <div className="flex flex-col gap-gutter-md">
              <div className="w-12 h-12 rounded-md bg-light-primary-container border border-light-inverse-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  verified_user
                </span>
              </div>
              <h1 className="font-headline text-headline-lg text-light-on-primary text-balance">
                Bank Team Authentication
              </h1>
              <p className="font-body text-body-md text-light-on-primary-container text-pretty">
                Sign in with your Meridian National Bank underwriter credentials to access the
                11-field loan prediction workbench, customer history records, and employee decision
                audit logs.
              </p>
            </div>

            <div className="pt-gutter-md border-t border-light-primary-container flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between text-body-sm text-light-on-primary-container">
                <span>Scoring Engine</span>
                <span className="font-mono text-mono-sm text-light-on-primary">RF v2.4</span>
              </div>
              <div className="flex items-center justify-between text-body-sm text-light-on-primary-container">
                <span>Audit Policy</span>
                <span className="font-mono text-mono-sm text-light-on-primary">
                  Dual-Record Logging
                </span>
              </div>
            </div>
          </section>

          {/* Right Sign-In Form */}
          <section className="lg:col-span-7 rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl shadow-[0_8px_24px_-4px_rgba(15,82,87,0.08)]">
            <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Select Underwriter Profile
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  All loan approvals and rejections recorded during this shift are attributed to the
                  signed-in officer.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm" role="radiogroup" aria-label="Underwriter account">
                {UNDERWRITERS.map((uw) => {
                  const isSelected = uw.id === selectedId;
                  return (
                    <button
                      key={uw.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedId(uw.id)}
                      className={`text-left rounded p-gutter-md border transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                        isSelected
                          ? 'bg-light-surface-variant border-light-primary'
                          : 'bg-light-surface-container-low border-light-outline-variant hover:bg-light-surface-container'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-xs">
                        <span className="font-label text-label-lg text-light-on-surface">
                          {uw.name}
                        </span>
                        <span className="font-mono text-mono-sm text-light-primary">
                          {uw.employeeCode}
                        </span>
                      </div>
                      <span className="block font-body text-body-sm text-light-on-surface-variant mt-1">
                        {uw.role} · {uw.branch}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    Staff Email
                  </span>
                  <input
                    type="email"
                    readOnly
                    value={selectedProfile.email}
                    className="min-h-10 rounded border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-xs font-mono text-mono-sm text-light-on-surface-variant"
                  />
                </label>

                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-light-on-surface">
                    Terminal Passcode
                  </span>
                  <input
                    type="password"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Enter terminal passcode"
                    className="min-h-10 rounded border border-light-outline bg-light-surface-container-lowest px-gutter-md py-gutter-xs font-mono text-mono-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </label>
              </div>

              {errorMessage && (
                <p role="alert" className="font-body text-body-sm text-light-error">
                  {errorMessage}
                </p>
              )}

              <div className="pt-gutter-md border-t border-light-outline-variant flex items-center justify-between gap-gutter-md">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Shift start: <span className="font-mono">{selectedProfile.shiftStart}</span>
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm min-h-10 rounded bg-light-primary text-light-on-primary font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    login
                  </span>
                  <span>Unlock Portal as {selectedProfile.name}</span>
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>

      <footer className="bg-light-primary text-light-on-primary border-t border-light-primary-container mt-auto">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <span className="font-label text-label-md text-light-on-primary">
            Meridian National Bank · Credit Risk &amp; Retail Underwriting Division
          </span>
          <span className="font-mono text-mono-sm text-light-on-primary-container">
            Equal Housing Lender · Member FDIC
          </span>
        </div>
      </footer>
    </div>
  );
};
