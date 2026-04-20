/**
 * InteractiveMap - Leaflet map with heatmap and zone markers
 * Shows Growth Velocity Score heatmap + clickable zone pins
 */

import React, { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import { useNavigate } from 'react-router-dom';
import { useHeatmapData, useZonesForMap } from '../../hooks/useData';
import { useFilterStore, useUIStore } from '../../store';
import { formatPsf, getHeatColor, CITY_CENTERS } from '../../utils/helpers';
import { GradeBadge, Spinner } from '../UI/SharedComponents';
import L from 'leaflet';

// Fix leaflet default icon issue with webpack
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

// Component to recenter map when city changes
const MapController = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center) map.flyTo(center, zoom || 11, { duration: 1.5 });
  }, [center, zoom, map]);
  return null;
};

// Heatmap layer using canvas overlay
const HeatmapLayer = ({ points }) => {
  const map = useMap();
  const layerRef = useRef(null);

  useEffect(() => {
    if (!points || points.length === 0) return;
    if (layerRef.current) map.removeLayer(layerRef.current);

    // Use circle markers as a simple heatmap substitute
    // (leaflet.heat plugin needed for real heatmap - this is a fallback)
    const group = L.layerGroup();
    points.forEach(p => {
      const color = getHeatColor(p.intensity);
      L.circle([p.lat, p.lng], {
        radius: 800,
        color: 'transparent',
        fillColor: color,
        fillOpacity: 0.25
      }).addTo(group);
    });

    group.addTo(map);
    layerRef.current = group;

    return () => { if (layerRef.current) map.removeLayer(layerRef.current); };
  }, [points, map]);

  return null;
};

export default function InteractiveMap({ height = '100%', showHeatmap = true, showMarkers = true }) {
  const navigate = useNavigate();
  const { selectedCity } = useFilterStore();
  const [mapReady, setMapReady] = useState(false);

  const cityConfig = CITY_CENTERS[selectedCity] || CITY_CENTERS.Mumbai;

  const { data: heatmapData, isLoading: heatLoading } = useHeatmapData(selectedCity);
  const { data: zoneData, isLoading: zonesLoading } = useZonesForMap({ city: selectedCity, minScore: 0 });

  const heatPoints = heatmapData?.data || [];
  const zones = zoneData?.data || [];

  const isLoading = heatLoading || zonesLoading;

  return (
    <div className="relative w-full" style={{ height }}>
      {isLoading && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] glass-card px-4 py-2 flex items-center gap-2 text-xs text-slate-400">
          <Spinner size="sm" /> Loading map data...
        </div>
      )}

      {/* Legend */}
      <div className="absolute bottom-6 left-4 z-[1000] glass-card p-3 text-xs">
        <p className="text-slate-400 font-medium mb-2">Growth Score</p>
        {[
          { label: '80-100', color: '#10b981' },
          { label: '60-79', color: '#3b82f6' },
          { label: '40-59', color: '#f59e0b' },
          { label: '20-39', color: '#f97316' },
          { label: '0-19', color: '#ef4444' },
        ].map(item => (
          <div key={item.label} className="flex items-center gap-2 mb-1">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ background: item.color }} />
            <span className="text-slate-500">{item.label}</span>
          </div>
        ))}
      </div>

      <MapContainer
        center={cityConfig.center}
        zoom={cityConfig.zoom}
        style={{ height: '100%', width: '100%', borderRadius: '12px' }}
        whenReady={() => setMapReady(true)}
        zoomControl={false}
      >
        {/* Dark tile layer */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://carto.com/">CARTO</a>'
          maxZoom={19}
        />

        <MapController center={cityConfig.center} zoom={cityConfig.zoom} />

        {/* Heatmap overlay */}
        {showHeatmap && heatPoints.length > 0 && <HeatmapLayer points={heatPoints} />}

        {/* Zone markers */}
        {showMarkers && zones.map(zone => {
          if (!zone.location?.coordinates) return null;
          const [lng, lat] = zone.location.coordinates;
          const score = zone.growthScore?.overall || 0;
          const color = getHeatColor(score / 100);

          return (
            <CircleMarker
              key={zone._id}
              center={[lat, lng]}
              radius={10}
              pathOptions={{
                color: color,
                fillColor: color,
                fillOpacity: 0.85,
                weight: 2
              }}
            >
              <Popup>
                <div className="min-w-[200px]">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-white font-display text-sm">{zone.name}</h3>
                    <GradeBadge grade={zone.investmentGrade} />
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Growth Score</span>
                      <span className="font-bold" style={{ color }}>{score}/100</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Price/sqft</span>
                      <span className="text-white">{formatPsf(zone.currentPricePerSqft)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Rental Yield</span>
                      <span className="text-white">{zone.avgRentalYield?.toFixed(1)}%</span>
                    </div>
                    {zone.undervalued && (
                      <div className="text-amber-400 text-[10px] font-medium mt-1">🔥 Undervalued vs city median</div>
                    )}
                  </div>

                  <button
                    onClick={() => navigate(`/zones/${zone._id}`)}
                    className="mt-3 w-full text-center text-[10px] py-1.5 rounded-lg bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 transition-colors"
                  >
                    View Full Analysis →
                  </button>
                </div>
              </Popup>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
