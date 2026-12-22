import React from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { hasFullSuiteAccess, useAuthStore } from '../store/authStore';

export const Layout: React.FC = () => {
  const { isAuthenticated, user } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={`/login${location.search}`} replace />;
  }

  if (!hasFullSuiteAccess(user)) {
    return <Navigate to="/solicitudes" replace />;
  }

  return (
    <div className="min-h-screen bg-[#F4F6FB] text-[#141D3B] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#DD1A2B] focus:text-white focus:text-xs focus:font-bold focus:outline-none focus:ring-2 focus:ring-[#1E2956]"
      >
        Saltar al contenido principal
      </a>

      {/* Top Fixed Enterprise Navigation */}
      <Navbar />

      {/* Main Enterprise Content View (Proporción consistente en todas las resoluciones) */}
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-[1400px] w-full mx-auto px-3 sm:px-5 lg:px-6 py-5 sm:py-6 focus:outline-none">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
