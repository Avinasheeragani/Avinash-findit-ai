import React from 'react';
import { FindItProvider, useFindIt } from './context/FindItContext';
import { AppShell } from './components/AppShell';
import { VerificationModal } from './components/VerificationModal';
import { HomePage } from './pages/HomePage';
import { DashboardPage } from './pages/DashboardPage';
import { ReportLostPage } from './pages/ReportLostPage';
import { ReportFoundPage } from './pages/ReportFoundPage';
import { FindItemPage } from './pages/FindItemPage';
import { AiDetectivePage } from './pages/AiDetectivePage';
import { CampusMapPage } from './pages/CampusMapPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { RecoveryTrackingPage } from './pages/RecoveryTrackingPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AdminPanelPage } from './pages/AdminPanelPage';
import { SettingsPage } from './pages/SettingsPage';

const PageRouter: React.FC = () => {
  const { activePage } = useFindIt();

  if (activePage === 'home') {
    return (
      <>
        <HomePage />
        <VerificationModal />
      </>
    );
  }

  const renderWorkspacePage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage />;
      case 'report-lost':
        return <ReportLostPage />;
      case 'report-found':
        return <ReportFoundPage />;
      case 'find-item':
        return <FindItemPage />;
      case 'ai-detective':
        return <AiDetectivePage />;
      case 'campus-map':
        return <CampusMapPage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'recovery-tracking':
        return <RecoveryTrackingPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'admin-panel':
        return <AdminPanelPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <AppShell>
      {renderWorkspacePage()}
      <VerificationModal />
    </AppShell>
  );
};

export default function App() {
  return (
    <FindItProvider>
      <PageRouter />
    </FindItProvider>
  );
}
