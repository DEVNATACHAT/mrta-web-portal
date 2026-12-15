import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../auth/AuthContext';
import { DemoStoreProvider } from '../mocks/mockStore';
import { ToastProvider } from '../shared/ui/Toast';
import { AppShell } from './layout/AppShell';
import { LoginPage } from '../features/auth/LoginPage';
import { HomePage } from '../features/home/HomePage';
import { CatalogPage } from '../features/catalog/CatalogPage';
import { DatasetDetailPage } from '../features/catalog/DatasetDetailPage';
import { DashboardsPage } from '../features/dashboards/DashboardsPage';
import { AiChatPage } from '../features/ai-chat/AiChatPage';
import { AccessRequestsPage } from '../features/access-requests/AccessRequestsPage';
import { NotificationsPage } from '../features/notifications/NotificationsPage';
import { AdminPage } from '../features/admin/AdminPage';
import { Forbidden403 } from '../shared/ui/Forbidden403';

function PortalRoutes() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/catalog" element={<CatalogPage />} />
        <Route path="/catalog/:datasetId" element={<DatasetDetailPage />} />
        <Route path="/dashboards" element={<DashboardsPage />} />
        <Route path="/dashboards/:dashboardId" element={<DashboardsPage />} />
        <Route path="/ai" element={<AiChatPage />} />
        <Route path="/ai/:sessionId" element={<AiChatPage />} />
        <Route path="/access-requests" element={<AccessRequestsPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/admin/users" element={<AdminPage />} />
        <Route path="/admin/audit-logs" element={<AdminPage />} />
        <Route path="/admin/settings" element={<AdminPage />} />
        <Route
          path="/403"
          element={
            <div className="page-content">
              <Forbidden403 />
            </div>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppShell>
  );
}

export function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <AuthProvider>
          <DemoStoreProvider>
            <PortalRoutes />
          </DemoStoreProvider>
        </AuthProvider>
      </ToastProvider>
    </HashRouter>
  );
}
