/**
 * Global State Store (Zustand)
 * Manages auth, filters, and UI state
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authAPI } from '../services/api';

// ─── Auth Store ───────────────────────────────────────────────────────────────
export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      error: null,

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const res = await authAPI.login({ email, password });
          localStorage.setItem('token', res.token);
          set({ user: res.user, token: res.token, isLoading: false });
          return true;
        } catch (err) {
          set({ error: err.message || 'Login failed', isLoading: false });
          return false;
        }
      },

      register: async (name, email, password) => {
        set({ isLoading: true, error: null });
        try {
          const res = await authAPI.register({ name, email, password });
          localStorage.setItem('token', res.token);
          set({ user: res.user, token: res.token, isLoading: false });
          return true;
        } catch (err) {
          set({ error: err.message || 'Registration failed', isLoading: false });
          return false;
        }
      },

      logout: () => {
        localStorage.removeItem('token');
        set({ user: null, token: null });
      },

      fetchMe: async () => {
        try {
          const res = await authAPI.getMe();
          set({ user: res.user });
        } catch {
          get().logout();
        }
      },

      clearError: () => set({ error: null })
    }),
    {
      name: 'auth-store',
      partialize: (state) => ({ token: state.token, user: state.user })
    }
  )
);

// ─── Filter Store ─────────────────────────────────────────────────────────────
export const useFilterStore = create((set) => ({
  selectedCity: 'Mumbai',
  minScore: 0,
  maxPrice: null,
  zoneType: null,
  investmentGrade: [],
  undervaluedOnly: false,
  emergingOnly: false,
  searchQuery: '',

  setCity: (city) => set({ selectedCity: city }),
  setMinScore: (score) => set({ minScore: score }),
  setMaxPrice: (price) => set({ maxPrice: price }),
  setZoneType: (type) => set({ zoneType: type }),
  setInvestmentGrade: (grades) => set({ investmentGrade: grades }),
  setUndervaluedOnly: (val) => set({ undervaluedOnly: val }),
  setEmergingOnly: (val) => set({ emergingOnly: val }),
  setSearchQuery: (q) => set({ searchQuery: q }),
  resetFilters: () => set({ minScore: 0, maxPrice: null, zoneType: null, investmentGrade: [], undervaluedOnly: false, emergingOnly: false, searchQuery: '' })
}));

// ─── UI Store ─────────────────────────────────────────────────────────────────
export const useUIStore = create((set) => ({
  sidebarOpen: true,
  activeTab: 'dashboard',
  selectedZoneId: null,
  compareZoneIds: [],
  mapCenter: [19.0760, 72.8777], // Mumbai default
  mapZoom: 11,
  isLoading: false,
  notifications: [],

  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  setSelectedZoneId: (id) => set({ selectedZoneId: id }),
  setMapCenter: (center) => set({ mapCenter: center }),
  setMapZoom: (zoom) => set({ mapZoom: zoom }),

  addToCompare: (id) => set((state) => ({
    compareZoneIds: state.compareZoneIds.includes(id)
      ? state.compareZoneIds
      : [...state.compareZoneIds.slice(-4), id]
  })),
  removeFromCompare: (id) => set((state) => ({
    compareZoneIds: state.compareZoneIds.filter(z => z !== id)
  })),
  clearCompare: () => set({ compareZoneIds: [] }),

  addNotification: (msg, type = 'info') => set((state) => ({
    notifications: [...state.notifications, { id: Date.now(), msg, type }]
  })),
  removeNotification: (id) => set((state) => ({
    notifications: state.notifications.filter(n => n.id !== id)
  }))
}));
