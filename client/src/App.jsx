import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';

const AuthPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthPage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const CreateTripPage = lazy(() =>
  import('./pages/CreateTripPage').then((m) => ({ default: m.CreateTripPage }))
);
const TripWorkspacePage = lazy(() =>
  import('./pages/TripWorkspacePage').then((m) => ({ default: m.TripWorkspacePage }))
);
const SharedTripPage = lazy(() =>
  import('./pages/SharedTripPage').then((m) => ({ default: m.SharedTripPage }))
);

function RouteLoader() {
  return (
    <div className="min-h-screen bg-offwhite flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-3 animate-pulse">
        <div className="h-8 w-44 mx-auto rounded-full bg-sand-200" />
        <div className="h-4 w-64 mx-auto rounded-full bg-sand-100" />
      </div>
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <RouteLoader />;
  }
  if (!user) return <Navigate to="/auth" replace />;
  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<RouteLoader />}>
            <AnimatePresence mode="wait">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/auth" element={<AuthPage />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/create" element={<CreateTripPage />} />
                <Route
                  path="/trips/:id"
                  element={
                    <ProtectedRoute>
                      <TripWorkspacePage />
                    </ProtectedRoute>
                  }
                />
                <Route path="/demo/munnar" element={<TripWorkspacePage demoMode />} />
                <Route path="/demo/preview" element={<TripWorkspacePage demoMode />} />
                <Route path="/shared/:shareSlug" element={<SharedTripPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </AnimatePresence>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
