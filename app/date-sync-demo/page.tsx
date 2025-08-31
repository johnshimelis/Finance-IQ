'use client';

import React from 'react';
import KPIDashboard from '@/app/dashboard/componenets/kpi-dashboard';
import Financials from '@/app/dashboard/componenets/financials';
import Profitability from '@/app/components/profitability';
import { DateProvider } from '@/app/context/DateContext';
import { NetSuiteInstanceProvider } from '@/app/context/NetSuiteInstanceContext';

export default function DateSyncDemoPage() {
  return (
    <DateProvider>
      <NetSuiteInstanceProvider>
        <div className="min-h-screen bg-muted">
          <div className="container mx-auto py-8">
            <h1 className="text-3xl font-bold text-center mb-8 text-foreground">
              Date Synchronization Demo
            </h1>
            <p className="text-center text-muted-foreground mb-8">
              This page demonstrates how the date pickers in all three components stay synchronized.
              Change a date in any component and watch the others update automatically.
            </p>
            
            <div className="space-y-12">
              {/* KPI Dashboard */}
              <div className="bg-card rounded-lg shadow-lg p-6">
                <h2 className="text-2xl font-semibold mb-4 text-blue-600 dark:text-blue-400">KPI Dashboard</h2>
                <div className="h-96 overflow-auto">
                  <KPIDashboard />
                </div>
              </div>
              
              {/* Financials */}
              <div className="bg-card rounded-lg shadow-lg p-6">
                <h2 className="text-2xl font-semibold mb-4 text-green-600 dark:text-green-400">Financials</h2>
                <div className="h-96 overflow-auto">
                  <Financials />
                </div>
              </div>
              
              {/* Profitability */}
              <div className="bg-card rounded-lg shadow-lg p-6">
                <h2 className="text-2xl font-semibold mb-4 text-purple-600">Profitability</h2>
                <div className="h-96 overflow-auto">
                  <Profitability />
                </div>
              </div>
            </div>
          </div>
        </div>
      </NetSuiteInstanceProvider>
    </DateProvider>
  );
}
