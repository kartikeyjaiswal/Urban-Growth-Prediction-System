/**
 * InfrastructurePage - Full infrastructure project browser
 */

import React from 'react';
import { SectionHeader } from '../components/UI/SharedComponents';
import InfrastructureList from '../components/Dashboard/InfrastructureList';

export default function InfrastructurePage() {
  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white font-display">Infrastructure Projects</h1>
        <p className="text-slate-500 text-sm mt-1">
          Municipal projects, tenders, and development announcements
        </p>
      </div>
      <InfrastructureList />
    </div>
  );
}
