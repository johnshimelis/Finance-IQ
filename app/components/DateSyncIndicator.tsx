'use client';

import React from 'react';
import { useDateContext } from '@/app/context/DateContext';
import { cn } from '@/lib/utils';
import { Calendar, CheckCircle, Clock } from 'lucide-react';

interface DateSyncIndicatorProps {
  className?: string;
}

export default function DateSyncIndicator({ className }: DateSyncIndicatorProps) {
  const { lastUpdated, updateSource, year, month, viewMode, activeQuarter, isInitialized, hasUserSetDate } = useDateContext();

  // Safety checks to prevent runtime errors
  if (!year || !month || !viewMode || !activeQuarter) {
    console.warn('DateSyncIndicator: Missing required date context properties', {
      year, month, viewMode, activeQuarter
    });
    return (
      <div className="p-3 rounded-lg border-2 border-gray-200 bg-gray-50 text-gray-500">
        <span>Date context not fully initialized...</span>
      </div>
    );
  }

  // Debug logging
  console.log('🔍 DateSyncIndicator Debug:', {
    year,
    month,
    viewMode,
    activeQuarter,
    isInitialized,
    hasUserSetDate,
    lastUpdated,
    updateSource
  });

  const getSourceLabel = (source: string | null) => {
    switch (source) {
      case 'kpi-dashboard':
        return 'KPI Dashboard';
      case 'financials':
        return 'Financials';
      case 'profitability':
        return 'Profitability';
      default:
        return 'System';
    }
  };

  const getSourceColor = (source: string | null) => {
    switch (source) {
      case 'kpi-dashboard':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'financials':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'profitability':
        return 'text-purple-600 bg-purple-50 border-purple-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getSourceIcon = (source: string | null) => {
    switch (source) {
      case 'kpi-dashboard':
        return '📊';
      case 'financials':
        return '💰';
      case 'profitability':
        return '📈';
      default:
        return '⚙️';
    }
  };

  const getMonthName = (monthNum: string) => {
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June', 
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return months[parseInt(monthNum) - 1];
  };

  const getQuarterName = (quarter: number) => {
    const quarters = {
      1: 'Q1 (Jan-Mar)',
      2: 'Q2 (Apr-Jun)',
      3: 'Q3 (Jul-Sep)',
      4: 'Q4 (Oct-Dec)'
    };
    return quarters[quarter as 1 | 2 | 3 | 4];
  };

  return (
    <div className={cn(
      "flex items-center justify-between p-3 rounded-lg border-2 transition-all duration-300",
      getSourceColor(updateSource),
      className
    )}>
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5 text-green-500" />
          <span className="font-medium">Date Synchronized</span>
        </div>
        <span className="text-gray-400">•</span>
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          <span className="font-medium">
            {viewMode === 'monthly' 
              ? `${getMonthName(month)} ${year}`
              : `${getQuarterName(activeQuarter)} ${year}`
            }
          </span>
        </div>
        <span className="text-gray-400">•</span>
        <div className="flex items-center gap-1">
          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
            {isInitialized ? 'Initialized' : 'Loading...'}
          </span>
        </div>
      </div>
      
      <div className="flex items-center gap-3 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">Last updated from</span>
          <div className="flex items-center gap-1">
            <span className="text-lg">{getSourceIcon(updateSource)}</span>
            <span className={cn("font-medium", updateSource ? 'text-current' : 'text-gray-600')}>
              {getSourceLabel(updateSource)}
            </span>
          </div>
        </div>
        <span className="text-gray-400">•</span>
        <div className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          <span className="text-gray-500">
            {new Date(lastUpdated).toLocaleTimeString()}
          </span>
        </div>
      </div>
    </div>
  );
}
