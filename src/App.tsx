import { Loader2 } from 'lucide-react';
import { AuthGateScreen } from './components/AuthGateScreen';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useAppContext } from './context/AppContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { DashboardPage } from './pages/DashboardPage';
import { GameHistoryPage } from './pages/GameHistoryPage';
import { GameReplayPage } from './pages/GameReplayPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { RankingsPage } from './pages/RankingsPage';
import { SettingsPage } from './pages/SettingsPage';

function AppRoutes() {
  const { activeRoute } = useAppContext();

  switch (activeRoute) {
    case 'dashboard':
      return <DashboardPage />;
    case 'game-replay':
      return <GameReplayPage />;
    case 'game-history':
      return <GameHistoryPage />;
    case 'performance':
      return <AnalyticsPage />;
    case 'rankings':
      return <RankingsPage />;
    case 'settings':
      return <SettingsPage />;
    case 'game-review':
    case 'openings':
    case 'ai-coach':
    case 'progress-reports':
      return <PlaceholderPage routeId={activeRoute} />;
    default:
      return <DashboardPage />;
  }
}

function AppGate() {
  const { authReady, authUser } = useAppContext();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F8FA] dark:bg-[#0B0E11] text-slate-600 dark:text-[#9CA3AF]">
        <div className="flex items-center gap-3 text-sm font-medium">
          <Loader2 className="w-5 h-5 animate-spin text-emerald-500" aria-hidden="true" />
          <span>Loading My Chess...</span>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return <AuthGateScreen />;
  }

  return (
    <DashboardLayout>
      <AppRoutes />
    </DashboardLayout>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppGate />
      </AppProvider>
    </ErrorBoundary>
  );
}
