/**
 * Custom Hooks
 * React Query-based data fetching hooks
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  zonesAPI, analyticsAPI, dashboardAPI,
  predictionsAPI, infrastructureAPI, listingsAPI
} from '../services/api';

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const useDashboardSummary = (city) =>
  useQuery({
    queryKey: ['dashboard', city],
    queryFn: () => dashboardAPI.getSummary(city ? { city } : {}),
    staleTime: 5 * 60 * 1000
  });

// ─── Zones ────────────────────────────────────────────────────────────────────
export const useZones = (params) =>
  useQuery({
    queryKey: ['zones', params],
    queryFn: () => zonesAPI.getAll(params),
    staleTime: 3 * 60 * 1000
  });

export const useZonesForMap = (params) =>
  useQuery({
    queryKey: ['zones-map', params],
    queryFn: () => zonesAPI.getForMap(params),
    staleTime: 5 * 60 * 1000
  });

export const useZone = (id) =>
  useQuery({
    queryKey: ['zone', id],
    queryFn: () => zonesAPI.getById(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000
  });

export const useCities = () =>
  useQuery({
    queryKey: ['cities'],
    queryFn: zonesAPI.getCities,
    staleTime: 30 * 60 * 1000
  });

// ─── Analytics ────────────────────────────────────────────────────────────────
export const useHeatmapData = (city) =>
  useQuery({
    queryKey: ['heatmap', city],
    queryFn: () => analyticsAPI.getHeatmap(city),
    enabled: !!city,
    staleTime: 5 * 60 * 1000
  });

export const useCityAnalytics = (city) =>
  useQuery({
    queryKey: ['city-analytics', city],
    queryFn: () => analyticsAPI.getCityAnalytics(city),
    enabled: !!city,
    staleTime: 5 * 60 * 1000
  });

export const useRecommendations = (params) =>
  useQuery({
    queryKey: ['recommendations', params],
    queryFn: () => analyticsAPI.getRecommendations(params),
    staleTime: 10 * 60 * 1000
  });

export const useMarketPulse = () =>
  useQuery({
    queryKey: ['market-pulse'],
    queryFn: analyticsAPI.getMarketPulse,
    staleTime: 10 * 60 * 1000
  });

export const useCompareZones = (ids) =>
  useQuery({
    queryKey: ['compare', ids],
    queryFn: () => analyticsAPI.compareZones(ids),
    enabled: ids?.length >= 2,
    staleTime: 5 * 60 * 1000
  });

// ─── Predictions ──────────────────────────────────────────────────────────────
export const useZonePredictions = (id) =>
  useQuery({
    queryKey: ['predictions', id],
    queryFn: () => predictionsAPI.getZonePredictions(id),
    enabled: !!id,
    staleTime: 60 * 60 * 1000 // 1 hour
  });

export const useCityPredictions = (city) =>
  useQuery({
    queryKey: ['city-predictions', city],
    queryFn: () => predictionsAPI.getCityPredictions(city),
    enabled: !!city,
    staleTime: 60 * 60 * 1000
  });

// ─── Infrastructure ───────────────────────────────────────────────────────────
export const useInfrastructure = (params) =>
  useQuery({
    queryKey: ['infrastructure', params],
    queryFn: () => infrastructureAPI.getAll(params),
    staleTime: 5 * 60 * 1000
  });

// ─── Listings ─────────────────────────────────────────────────────────────────
export const useListings = (params) =>
  useQuery({
    queryKey: ['listings', params],
    queryFn: () => listingsAPI.getAll(params),
    staleTime: 3 * 60 * 1000
  });

// ─── Mutations ────────────────────────────────────────────────────────────────
export const useRecalculateZone = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => zonesAPI.recalculate(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries(['zone', id]);
      qc.invalidateQueries(['zones-map']);
      qc.invalidateQueries(['heatmap']);
    }
  });
};

export const useRefreshDashboard = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (city) => dashboardAPI.refresh(city),
    onSuccess: () => qc.invalidateQueries()
  });
};
