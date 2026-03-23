import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import AppShell from '@/layout/AppShell';
import Login from '@/pages/Login';
import SetupWizard from '@/pages/SetupWizard';
import Dashboard from '@/pages/Dashboard';
import Alerts from '@/pages/Alerts';
import Incidents from '@/pages/Incidents';
import Cases from '@/pages/Cases';
import Files from '@/pages/Files';
import Settings from '@/pages/Settings';
import AuditLogs from '@/pages/AuditLogs';
import IntruderLive from '@/pages/IntruderLive';
import ThreatIntel from '@/pages/ThreatIntel';
import MalwareLab from '@/pages/MalwareLab';
import ForensicsLab from '@/pages/ForensicsLab';
import Assets from '@/pages/Assets';
import IncidentDetail from '@/pages/IncidentDetail';
import CaseDetailPage from '@/pages/CaseDetail';
import AssetDetail from '@/pages/AssetDetail';
import Deception from '@/pages/Deception';
import Identity from '@/pages/Identity';
import Messages from '@/pages/Messages';
import Calendar from '@/pages/Calendar';
import { MessagesCalendarProvider } from '@/mocks/messages-calendar-store';
import LiveCallWidget from '@/components/shared/LiveCallWidget';
import { initTheme } from '@/hooks/useTheme';
import { ConfirmDialogProvider } from '@/components/ui/ConfirmDialog';

// Apply stored theme before first render (no flash)
initTheme();

function isAuthenticated(): boolean {
  return !!localStorage.getItem('eye_jwt');
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return (
    <>
      {children}
      <LiveCallWidget />
    </>
  );
}

export default function App() {
  return (
    <MessagesCalendarProvider>
      <ConfirmDialogProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/setup" element={<SetupWizard />} />
            <Route
              element={
                <ProtectedRoute>
                  <AppShell />
                </ProtectedRoute>
              }
            >
              <Route path="/"             element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard"    element={<Dashboard />} />
              <Route path="/alerts"       element={<Alerts />} />
              <Route path="/incidents"    element={<Incidents />} />
              <Route path="/incidents/:id" element={<IncidentDetail />} />
              <Route path="/cases"        element={<Cases />} />
              <Route path="/cases/:id"    element={<CaseDetailPage />} />
              <Route path="/reports"      element={<Navigate to="/files" replace />} />
              <Route path="/files"        element={<Files />} />
              <Route path="/intruder"     element={<IntruderLive />} />
              <Route path="/threat-intel" element={<ThreatIntel />} />
              <Route path="/malwarelab"   element={<MalwareLab />} />
              <Route path="/forensics"    element={<ForensicsLab />} />
              <Route path="/assets"       element={<Assets />} />
              <Route path="/assets/:id"   element={<AssetDetail />} />
              <Route path="/deception"    element={<Deception />} />
              <Route path="/identity"     element={<Identity />} />
              <Route path="/audit"        element={<AuditLogs />} />
              <Route path="/settings"     element={<Settings />} />
              <Route path="/collaboration" element={<Messages />} />
              <Route path="/calendar"     element={<Calendar />} />
              <Route path="*"             element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ConfirmDialogProvider>
    </MessagesCalendarProvider>
  );
}
