import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { isPrivacyPolicyReady } from './lib/privacyConfig';
import { HomePage } from './pages/HomePage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ReviewSessionPage } from './pages/ReviewSessionPage';
import { lazy, Suspense } from 'react';
const RoomPage = lazy(async () => ({
  default: (await import('./pages/RoomPage')).RoomPage,
}));
import { SettingsPage } from './pages/SettingsPage';
import { StatsPage } from './pages/StatsPage';
import { StudyBlockPage } from './pages/StudyBlockPage';
import { AppProvider } from './store/AppContext';

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/review" element={<ReviewSessionPage />} />
              <Route path="/study/:subjectId" element={<StudyBlockPage />} />
              <Route
                path="/study/:subjectId/:blockId"
                element={<StudyBlockPage />}
              />
              <Route
                path="/room"
                element={
                  <Suspense fallback={<p role="status">방을 불러오는 중…</p>}>
                    <RoomPage />
                  </Suspense>
                }
              />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              {isPrivacyPolicyReady && (
                <Route path="/privacy" element={<PrivacyPage />} />
              )}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
