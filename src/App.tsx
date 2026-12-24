import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { HomePage } from './pages/HomePage';
import { ReviewSessionPage } from './pages/ReviewSessionPage';
import { RoomPage } from './pages/RoomPage';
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
              <Route path="/room" element={<RoomPage />} />
              <Route path="/stats" element={<StatsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </AppProvider>
    </ErrorBoundary>
  );
}
