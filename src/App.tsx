/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { ApplicantLoanHistory } from './components/ApplicantLoanHistory';
import { BankTeamLogin } from './components/BankTeamLogin';
import { EmployeeDecisionHistory } from './components/EmployeeDecisionHistory';
import { LoanPredictionWorkbench } from './components/LoanPredictionWorkbench';
import { ModelMethodologyLab } from './components/ModelMethodologyLab';
import { PortalShell } from './components/PortalShell';
import { UnderwritingHome } from './components/UnderwritingHome';
import { INITIAL_APPLICATIONS, UNDERWRITERS } from './data/underwritingData';
import { LoanApplicationRecord, PortalRoute, UnderwriterProfile } from './types/underwriting';

const STORAGE_KEY_RECORDS = 'meridian_underwrite_records_v1';
const STORAGE_KEY_USER = 'meridian_underwrite_user_v1';

export default function App() {
  const [applications, setApplications] = useState<LoanApplicationRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_RECORDS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_APPLICATIONS;
  });

  const [currentUser, setCurrentUser] = useState<UnderwriterProfile | null>(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_KEY_USER);
      if (savedId === 'signed_out') return null;
      if (savedId) {
        const found = UNDERWRITERS.find((u) => u.id === savedId);
        if (found) return found;
      }
    } catch {
      // ignore storage errors
    }
    return UNDERWRITERS[0];
  });

  const [lastUser, setLastUser] = useState<UnderwriterProfile | null>(UNDERWRITERS[0]);
  const [activeRoute, setActiveRoute] = useState<PortalRoute>('home');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_RECORDS, JSON.stringify(applications));
    } catch {
      // ignore storage errors
    }
  }, [applications]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_USER, currentUser ? currentUser.id : 'signed_out');
    } catch {
      // ignore storage errors
    }
  }, [currentUser]);

  const handleNavigate = (route: PortalRoute) => {
    setActiveRoute(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    setLastUser(currentUser);
    setCurrentUser(null);
  };

  const handleSignIn = (profile: UnderwriterProfile) => {
    setCurrentUser(profile);
    setActiveRoute('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDecision = (record: LoanApplicationRecord) => {
    setApplications((prev) => [record, ...prev]);
  };

  if (!currentUser) {
    return <BankTeamLogin onSignIn={handleSignIn} lastSignedOutUser={lastUser} />;
  }

  return (
    <PortalShell
      activeRoute={activeRoute}
      onNavigate={handleNavigate}
      currentUser={currentUser}
      onLogout={handleLogout}
    >
      {activeRoute === 'home' && (
        <UnderwritingHome
          currentUser={currentUser}
          applications={applications}
          onNavigate={handleNavigate}
          onLogout={handleLogout}
        />
      )}

      {activeRoute === 'eligibility' && (
        <LoanPredictionWorkbench
          currentUser={currentUser}
          onSaveDecision={handleSaveDecision}
          onNavigate={handleNavigate}
        />
      )}

      {activeRoute === 'applicant-history' && (
        <ApplicantLoanHistory applications={applications} onNavigate={handleNavigate} />
      )}

      {activeRoute === 'employee-history' && (
        <EmployeeDecisionHistory currentUser={currentUser} applications={applications} />
      )}

      {activeRoute === 'model-lab' && <ModelMethodologyLab />}
    </PortalShell>
  );
}
