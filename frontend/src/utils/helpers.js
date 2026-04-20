/**
 * Utility functions used across the app
 */

/** Format price to Indian locale (₹ Cr / ₹ L) */
export const formatPrice = (price) => {
  if (!price) return '—';
  if (price >= 10000000) return `₹${(price / 10000000).toFixed(2)} Cr`;
  if (price >= 100000) return `₹${(price / 100000).toFixed(1)} L`;
  return `₹${price.toLocaleString('en-IN')}`;
};

/** Format price per sqft */
export const formatPsf = (psf) => {
  if (!psf) return '—';
  return `₹${psf.toLocaleString('en-IN')}/sqft`;
};

/** Return Tailwind color class based on score 0-100 */
export const getScoreColor = (score) => {
  if (score >= 80) return 'text-emerald-400';
  if (score >= 65) return 'text-green-400';
  if (score >= 50) return 'text-yellow-400';
  if (score >= 35) return 'text-orange-400';
  return 'text-red-400';
};

/** Return bg color class for grade badge */
export const getGradeBg = (grade) => {
  const map = {
    'A+': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    'A': 'bg-green-500/20 text-green-300 border-green-500/30',
    'B+': 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
    'B': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
    'C': 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30',
    'D': 'bg-red-500/20 text-red-300 border-red-500/30',
  };
  return map[grade] || 'bg-gray-500/20 text-gray-300 border-gray-500/30';
};

/** Heatmap color for Leaflet based on intensity 0-1 */
export const getHeatColor = (intensity) => {
  if (intensity > 0.8) return '#10b981';
  if (intensity > 0.6) return '#3b82f6';
  if (intensity > 0.4) return '#f59e0b';
  if (intensity > 0.2) return '#f97316';
  return '#ef4444';
};

/** Format growth rate as percentage string */
export const formatGrowth = (rate) => {
  if (rate === null || rate === undefined) return '—';
  const sign = rate >= 0 ? '+' : '';
  return `${sign}${rate.toFixed(1)}%`;
};

/** Map infrastructure category to emoji */
export const getCategoryIcon = (category) => {
  const icons = {
    metro_rail: '🚇', highway: '🛣️', it_park: '💻',
    hospital: '🏥', school: '🎓', airport_expansion: '✈️',
    smart_city: '🌆', industrial_corridor: '🏭',
    commercial_hub: '🏢', sports_complex: '🏟️',
    railway_station: '🚂', flyover: '🌉', other: '📍'
  };
  return icons[category] || '📍';
};

/** Status color for infrastructure projects */
export const getStatusColor = (status) => {
  const map = {
    announced: 'bg-blue-500/20 text-blue-300',
    tendered: 'bg-purple-500/20 text-purple-300',
    under_construction: 'bg-yellow-500/20 text-yellow-300',
    completed: 'bg-emerald-500/20 text-emerald-300',
    cancelled: 'bg-red-500/20 text-red-300',
  };
  return map[status] || 'bg-gray-500/20 text-gray-300';
};

/** Debounce function */
export const debounce = (fn, delay) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
};

/** City center coordinates for map */
export const CITY_CENTERS = {
  Mumbai: { center: [19.0760, 72.8777], zoom: 11 },
  Bangalore: { center: [12.9716, 77.5946], zoom: 11 },
  Hyderabad: { center: [17.3850, 78.4867], zoom: 11 },
  Pune: { center: [18.5204, 73.8567], zoom: 11 },
  Delhi: { center: [28.7041, 77.1025], zoom: 11 },
  Noida: { center: [28.5355, 77.3910], zoom: 12 },
  Gurugram: { center: [28.4595, 77.0266], zoom: 12 },
  Chennai: { center: [13.0827, 80.2707], zoom: 11 },
};
