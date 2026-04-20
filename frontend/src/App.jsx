/**
 * App.jsx - Root component with routing and providers
 */

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DashboardPage from './pages/DashboardPage';
import MapPage from './pages/MapPage';
import ZoneDetailPage from './pages/ZoneDetailPage';
import AnalyticsPage from './pages/AnalyticsPage';
import InfrastructurePage from './pages/InfrastructurePage';
import RecommendationsPage from './pages/RecommendationsPage';
import LoginPage from './pages/LoginPage';
import Layout from './components/UI/Layout';
import { useAuthStore } from './store';

import 'leaflet/dist/leaflet.css';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  }
});

// Protected route wrapper
const ProtectedRoute = ({ children }) => {
  const token = useAuthStore(s => s.token);
  return token ? children : <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="map" element={<MapPage />} />
            <Route path="zones/:id" element={<ZoneDetailPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="infrastructure" element={<InfrastructurePage />} />
            <Route path="recommendations" element={<RecommendationsPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
