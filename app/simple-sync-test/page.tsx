'use client';

import React, { useState } from 'react';
import { DateProvider } from '@/app/context/DateContext';
import { useDateContext } from '@/app/context/DateContext';
import DateSyncIndicator from '@/app/components/DateSyncIndicator';

// Simple test component
function DateTestComponent({ name, color }: { name: string; color: string }) {
  const { 
    year, 
    month, 
    viewMode, 
    activeQuarter,
    setYear, 
    setMonth, 
    setViewMode, 
    setActiveQuarter,
    isInitialized,
    hasUserSetDate
  } = useDateContext();

  const [localCount, setLocalCount] = useState(0);

  const handleDateChange = () => {
    const newYear = (parseInt(year) + 1).toString();
    setYear(newYear, name.toLowerCase());
    setLocalCount(prev => prev + 1);
  };

  const handleViewModeChange = () => {
    const newMode = viewMode === 'monthly' ? 'quarterly' : 'monthly';
    setViewMode(newMode, name.toLowerCase());
    setLocalCount(prev => prev + 1);
  };

  return (
    <div className={`p-6 rounded-lg border-2 ${color} bg-opacity-10`}>
      <h3 className={`text-lg font-semibold mb-4 ${color}`}>{name}</h3>
      
      <div className="space-y-2 mb-4">
        <p><strong>Year:</strong> {year}</p>
        <p><strong>Month:</strong> {month}</p>
        <p><strong>View Mode:</strong> {viewMode}</p>
        <p><strong>Quarter:</strong> {activeQuarter}</p>
        <p><strong>Initialized:</strong> {isInitialized ? '✅' : '❌'}</p>
        <p><strong>User Set Date:</strong> {hasUserSetDate ? '✅' : '❌'}</p>
        <p><strong>Local Changes:</strong> {localCount}</p>
      </div>

      <div className="space-x-2">
        <button 
          onClick={handleDateChange}
          className="px-3 py-1 bg-blue-50 dark:bg-blue-900/200 text-white rounded hover:bg-blue-600"
        >
          Change Year
        </button>
        <button 
          onClick={handleViewModeChange}
          className="px-3 py-1 bg-green-50 dark:bg-green-900/200 text-white rounded hover:bg-green-600"
        >
          Toggle View Mode
        </button>
      </div>
    </div>
  );
}

export default function SimpleSyncTestPage() {
  return (
    <DateProvider>
      <div className="min-h-screen bg-muted p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold text-center mb-8 text-foreground">
            Simple Date Synchronization Test
          </h1>
          
          <p className="text-center text-muted-foreground mb-8">
            This page tests the basic date synchronization without complex components.
            Change a date in any component and watch the others update automatically.
          </p>

          {/* Date Synchronization Indicator */}
          <div className="mb-8">
            <DateSyncIndicator />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <DateTestComponent name="Component A" color="border-blue-500 text-blue-600 dark:text-blue-400" />
            <DateTestComponent name="Component B" color="border-green-500 text-green-600 dark:text-green-400" />
            <DateTestComponent name="Component C" color="border-purple-500 text-purple-600" />
          </div>

          <div className="mt-8 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <h3 className="font-semibold text-yellow-800 dark:text-yellow-300 mb-2">Test Instructions:</h3>
            <ol className="list-decimal list-inside space-y-1 text-yellow-700">
              <li>Click "Change Year" in any component</li>
              <li>Verify all components show the same year</li>
              <li>Click "Toggle View Mode" in any component</li>
              <li>Verify all components show the same view mode</li>
              <li>Check the DateSyncIndicator shows the correct source</li>
            </ol>
          </div>
        </div>
      </div>
    </DateProvider>
  );
}
