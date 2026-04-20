/**
 * API Service
 * Centralized Axios instance with auth interceptors and typed helpers
 */

import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || '/api';

// Create Axios instance
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' }
});

// Request interceptor: attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 globally
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error.response?.data || error);
  }
);

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updatePreferences: (data) => api.put('/auth/preferences', data),
  toggleSaveZone: (zoneId) => api.post(`/auth/save-zone/${zoneId}`)
};

// ─── Zones ────────────────────────────────────────────────────────────────────
export const zonesAPI = {
  getAll: (params) => api.get('/zones', { params }),
  getForMap: (params) => api.get('/zones/map', { params }),
  getById: (id) => api.get(`/zones/${id}`),
  getBySlug: (slug) => api.get(`/zones/slug/${slug}`),
  getCities: () => api.get('/zones/cities/list'),
  getNearby: (lat, lng, radius) => api.get('/zones/nearby', { params: { lat, lng, radius } }),
  create: (data) => api.post('/zones', data),
  update: (id, data) => api.put(`/zones/${id}`, data),
  recalculate: (id) => api.post(`/zones/${id}/recalculate`)
};

// ─── Listings ─────────────────────────────────────────────────────────────────
export const listingsAPI = {
  getAll: (params) => api.get('/listings', { params }),
  getById: (id) => api.get(`/listings/${id}`),
  getStats: (zoneId) => api.get(`/listings/stats/${zoneId}`)
};

// ─── Infrastructure ───────────────────────────────────────────────────────────
export const infrastructureAPI = {
  getAll: (params) => api.get('/infrastructure', { params }),
  getById: (id) => api.get(`/infrastructure/${id}`),
  create: (data) => api.post('/infrastructure', data),
  update: (id, data) => api.put(`/infrastructure/${id}`, data)
};

// ─── Analytics ────────────────────────────────────────────────────────────────
export const analyticsAPI = {
  getHeatmap: (city) => api.get(`/analytics/heatmap/${city}`),
  getCityAnalytics: (city) => api.get(`/analytics/city/${city}`),
  getRecommendations: (params) => api.get('/analytics/recommendations', { params }),
  compareZones: (ids) => api.get('/analytics/compare', { params: { ids: ids.join(',') } }),
  getMarketPulse: () => api.get('/analytics/market-pulse')
};

// ─── Predictions ──────────────────────────────────────────────────────────────
export const predictionsAPI = {
  getZonePredictions: (id, refresh = false) => api.get(`/predictions/zone/${id}`, { params: { refresh } }),
  getCityPredictions: (city) => api.get(`/predictions/city/${city}`),
  regenerate: (city) => api.post(`/predictions/regenerate/${city}`)
};

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const dashboardAPI = {
  getSummary: (params) => api.get('/dashboard/summary', { params }),
  refresh: (city) => api.post('/dashboard/refresh', { city })
};

export default api;
