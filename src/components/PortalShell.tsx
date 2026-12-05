import React from 'react';
import { PortalRoute, UnderwriterProfile } from '../types/underwriting';

interface PortalShellProps {
  activeRoute: PortalRoute;
  onNavigate: (route: PortalRoute) => void;
  currentUser: UnderwriterProfile;
  onLogout: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { route: PortalRoute; label: string }[] = [
  { route: 'home', label: 'Home' },
  { route: 'eligibility', label: 'Check Eligibility' },
  { route: 'applicant-history', label: 'Loan History' },
  { route: 'employee-history', label: 'Employee History' },
  { route: 'model-lab', label: 'Model Lab' },
];

export const PortalShell: React.FC<PortalShellProps> = ({
  activeRoute,
  onNavigate,
  currentUser,
  onLogout,
  children,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface font-body">
      {/* Shared Authenticated App Shell */}
      <header className="bg-light-primary text-light-on-primary border-b border-light-primary-container">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-lg">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-gutter-sm text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-on-primary rounded"
            >
              <div className="w-10 h-10 rounded bg-light-surface-container-lowest text-light-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                  account_balance
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-headline-sm text-light-on-primary whitespace-nowrap">
                  Meridian Underwrite
                </span>
                <span className="font-body text-body-sm text-light-on-primary-container whitespace-nowrap">
                  Loan Approval Team Portal
                </span>
              </div>
            </button>

            <nav aria-label="Primary navigation" className="flex flex-wrap items-center gap-gutter-xs">
              {NAV_ITEMS.map((item) => {
                const isActive = activeRoute === item.route;
                return (
                  <button
                    key={item.route}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onNavigate(item.route)}
                    className={`px-gutter-md py-gutter-xs rounded font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-on-primary ${
                      isActive
                        ? 'bg-light-primary-container text-light-on-primary border border-light-inverse-primary'
                        : 'text-light-on-primary-container border border-transparent hover:bg-light-primary-container hover:text-light-on-primary'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-gutter-md shrink-0">
            <div className="hidden sm:flex flex-col items-end">
              <span className="font-label text-label-md text-light-on-primary whitespace-nowrap">
                {currentUser.name}
              </span>
              <span className="font-body text-body-sm text-light-on-primary-container whitespace-nowrap">
                {currentUser.role}
              </span>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs min-h-10 rounded bg-light-primary-container border border-light-inverse-primary text-light-on-primary font-label text-label-lg whitespace-nowrap shrink-0 transition-colors duration-state-change ease-state-change hover:bg-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-on-primary"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
              <span>Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-page-margin py-gutter-xl flex flex-col gap-gutter-xl">
        {children}
      </main>

      {/* Shared Bank Footer */}
      <footer className="bg-light-primary text-light-on-primary border-t border-light-primary-container mt-auto">
        <div className="max-w-7xl mx-auto px-page-margin py-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="font-label text-label-md text-light-on-primary">
              Meridian National Bank
            </span>
            <span className="font-body text-body-sm text-light-on-primary-container">
              · Credit Risk &amp; Retail Underwriting Division · Equal Housing Lender · Member FDIC
            </span>
          </div>
          <span className="font-mono text-mono-sm text-light-on-primary-container tabular-nums">
            Internal Audit Portal · All decisions logged
          </span>
        </div>
      </footer>
    </div>
  );
};
