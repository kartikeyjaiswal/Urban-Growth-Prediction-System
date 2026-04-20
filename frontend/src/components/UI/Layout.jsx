/**
 * Layout - App shell with sidebar and topbar
 */

import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore, useFilterStore, useUIStore } from '../../store';
import { useCities } from '../../hooks/useData';

const NAV_ITEMS = [
  { to: '/dashboard', icon: '⬡', label: 'Dashboard' },
  { to: '/map', icon: '◎', label: 'Zone Map' },
  { to: '/analytics', icon: '⟁', label: 'Analytics' },
  { to: '/infrastructure', icon: '⊞', label: 'Infrastructure' },
  { to: '/recommendations', icon: '✦', label: 'Recommendations' },
];

export default function Layout() {
  const { user, logout } = useAuthStore();
  const { selectedCity, setCity } = useFilterStore();
  const { sidebarOpen, setSidebarOpen } = useUIStore();
  const navigate = useNavigate();
  const { data: citiesData } = useCities();
  const cities = citiesData?.data || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0f1e]">
      {/* ── Sidebar ─────────────────────────────────────────────────────────── */}
      <aside className={`${sidebarOpen ? 'w-56' : 'w-16'} flex-shrink-0 transition-all duration-300 border-r border-slate-800 flex flex-col bg-[#0f172a]`}>
        {/* Logo */}
        <div className="h-16 flex items-center px-4 border-b border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">U</div>
          {sidebarOpen && (
            <div className="ml-3 overflow-hidden">
              <div className="font-bold text-sm text-white font-display leading-tight">UrbanPulse</div>
              <div className="text-[10px] text-slate-500">Growth Analytics</div>
            </div>
          )}
        </div>

        {/* City selector */}
        {sidebarOpen && cities.length > 0 && (
          <div className="px-3 pt-4">
            <select
              value={selectedCity}
              onChange={e => setCity(e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-300 focus:outline-none focus:border-sky-500"
            >
              {cities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 py-4 px-2 space-y-1">
          {NAV_ITEMS.map(item => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all
                ${isActive
                  ? 'bg-sky-500/15 text-sky-400 font-medium'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`
              }
            >
              <span className="text-base w-5 text-center flex-shrink-0">{item.icon}</span>
              {sidebarOpen && <span>{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="border-t border-slate-800 p-3">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-pink-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {user.name?.[0]?.toUpperCase() || 'U'}
              </div>
              {sidebarOpen && (
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-white font-medium truncate">{user.name}</div>
                  <button onClick={handleLogout} className="text-[10px] text-slate-500 hover:text-red-400 transition-colors">
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button onClick={() => navigate('/login')} className="text-xs text-sky-400 hover:text-sky-300 transition-colors">
              {sidebarOpen ? 'Sign in' : '→'}
            </button>
          )}
        </div>
      </aside>

      {/* ── Main content ─────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-[#0f172a] flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-slate-400 hover:text-white transition-colors"
          >
            ☰
          </button>
          <div className="flex items-center gap-4">
            <div className="text-xs text-slate-500">
              <span className="text-emerald-400 font-medium">●</span> Live Data
            </div>
            <div className="h-4 w-px bg-slate-700" />
            <div className="text-xs text-slate-400">{selectedCity}</div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
