import { LoadScript } from '@react-google-maps/api';
import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAppSelector } from './store';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

const MAPS_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY as string;

function RequireParent({ children }: { children: ReactNode }) {
  const user = useAppSelector(s => s.auth.user);
  if (!user || user.role !== 'parent') return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function RedirectIfLogged({ children }: { children: ReactNode }) {
  const user = useAppSelector(s => s.auth.user);
  if (user?.role === 'parent') return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <LoadScript
      googleMapsApiKey={MAPS_KEY}
      loadingElement={<div className="center-loading">Cargando mapa…</div>}
    >
      <Routes>
        <Route
          path="/login"
          element={
            <RedirectIfLogged>
              <LoginPage />
            </RedirectIfLogged>
          }
        />
        <Route
          path="/register"
          element={
            <RedirectIfLogged>
              <RegisterPage />
            </RedirectIfLogged>
          }
        />
        <Route
          path="/"
          element={
            <RequireParent>
              <DashboardPage />
            </RequireParent>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </LoadScript>
  );
}
