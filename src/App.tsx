import { AppProvider, useAppContext } from './context/AppContext';
import { DashboardLayout } from './layouts/DashboardLayout';
import { DashboardPage } from './pages/DashboardPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { SettingsPage } from './pages/SettingsPage';

function AppRoutes() {
  const { activeRoute } = useAppContext();

  switch (activeRoute) {
    case 'dashboard':
      return <DashboardPage />;
    case 'settings':
      return <SettingsPage />;
    case 'game-review':
    case 'game-history':
    case 'performance':
    case 'openings':
    case 'ai-coach':
    case 'progress-reports':
    case 'rankings':
      return <PlaceholderPage routeId={activeRoute} />;
    default:
      return <DashboardPage />;
  }
}

export default function App() {
  return (
    <AppProvider>
      <DashboardLayout>
        <AppRoutes />
      </DashboardLayout>
    </AppProvider>
  );
}
