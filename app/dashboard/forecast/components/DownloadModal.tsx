"use client";

import { useState } from 'react';
import { X, Download, Calendar, FileText, BarChart3, TrendingUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import React from 'react'; // Added missing import

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownload: (options: DownloadOptions) => void;
  allPeriods?: string[]; // Add this prop to receive actual periods
}

interface DownloadOptions {
  rangeType: 'month' | 'quarter' | 'year';
  statements: {
    profitLoss: boolean;
    balanceSheet: boolean;
    cashFlow: boolean;
  };
  periodRange: [number, number];
}

export default function DownloadModal({ isOpen, onClose, onDownload, allPeriods = [] }: DownloadModalProps) {
  const [rangeType, setRangeType] = useState<'month' | 'quarter' | 'year'>('month');
  const [statements, setStatements] = useState({
    profitLoss: true,
    balanceSheet: true,
    cashFlow: true,
  });
  
  // Set default period range to include all available periods
  const defaultStartIndex = 0;
  const defaultEndIndex = Math.max(0, allPeriods.length - 1);
  const [periodRange, setPeriodRange] = useState<[number, number]>([defaultStartIndex, defaultEndIndex]);

  // Update period range when allPeriods changes
  React.useEffect(() => {
    if (allPeriods.length > 0) {
      setPeriodRange([0, allPeriods.length - 1]);
    }
  }, [allPeriods]);

  // Get current periods and labels from actual data
  const startLabel = allPeriods[periodRange[0]] || 'Start';
  const endLabel = allPeriods[periodRange[1]] || 'End';
  const maxPeriods = Math.max(0, allPeriods.length - 1);

  const handleDownload = () => {
    onDownload({
      rangeType,
      statements,
      periodRange,
    });
    onClose();
  };

  // Handle range type change and reset period range
  const handleRangeTypeChange = (type: 'month' | 'quarter' | 'year') => {
    setRangeType(type);
    // Reset to include all available periods
    setPeriodRange([0, Math.max(0, allPeriods.length - 1)]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[999999]">
      <div className="bg-card rounded-lg shadow-xl max-w-md w-full mx-4 max-h-[90vh] overflow-hidden px-6">
        
        
        <div className="flex items-center justify-between mb-8">
          <h2 className="text-xl font-semibold text-foreground">Export Forecast Data</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        

        <div className="space-y-6">

          {/* Scenario Info */}
          <div className="bg-[#FFC615]/10 border border-[#FFC615]/20 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-[#FFC615]" />
              <span className="font-medium text-foreground">Best Case Scenario</span>
              <p className="text-sm text-muted-foreground">Rolling from <span className="font-medium text-foreground">Mar 2025</span></p>
 
            </div>
          </div>


          {/* Range Type Selection */}
          <div className="space-y-3">
            <div className="flex gap-2">
              <button
                onClick={() => handleRangeTypeChange('month')}
                className={`
                  flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                  ${rangeType === 'month' 
                    ? 'bg-[#0074C7] text-white shadow-lg shadow-[#0074C7]/25' 
                    : 'bg-secondary text-muted-foreground hover:bg-secondary hover:text-[#081D40]'
                  }
                `}
              >
                Month
              </button>
              <button
                onClick={() => handleRangeTypeChange('quarter')}
                className={`
                  flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                  ${rangeType === 'quarter' 
                    ? 'bg-[#0074C7] text-white shadow-lg shadow-[#0074C7]/25' 
                    : 'bg-secondary text-muted-foreground hover:bg-secondary hover:text-[#081D40]'
                  }
                `}
              >
                Quarter
              </button>
              <button
                onClick={() => handleRangeTypeChange('year')}
                className={`
                  flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                  ${rangeType === 'year' 
                    ? 'bg-[#0074C7] text-white shadow-lg shadow-[#0074C7]/25' 
                    : 'bg-secondary text-muted-foreground hover:bg-secondary hover:text-[#081D40]'
                  }
                `}
              >Year
              </button>
            </div>
          </div>
          {/* Financial Statements */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-foreground">Financial Statements</Label>
            <div className="space-y-3">
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="profitLoss"
                  checked={statements.profitLoss}
                  onCheckedChange={(checked) => 
                    setStatements(prev => ({ ...prev, profitLoss: checked as boolean }))
                  }
                />
                <Label htmlFor="profitLoss" className="text-sm flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#0074C7]" />
                  Profit & Loss
                </Label>

              </div>
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="balanceSheet"
                  checked={statements.balanceSheet}
                  onCheckedChange={(checked) => 
                    setStatements(prev => ({ ...prev, balanceSheet: checked as boolean }))
                  }
                />
                <Label htmlFor="balanceSheet" className="text-sm flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#0074C7]" />
                  Balance Sheet
                </Label>
              </div>
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="cashFlow"
                  checked={statements.cashFlow}
                  onCheckedChange={(checked) => 
                    setStatements(prev => ({ ...prev, cashFlow: checked as boolean }))
                  }
                />
                <Label htmlFor="cashFlow" className="text-sm flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#0074C7]" />
                  Cash Flow
                </Label>
              </div>
            </div>
          </div>




          {/* Period Range */}
          <div className="space-y-3">
            <div>
              <Label className="text-sm font-medium text-foreground">Period Range</Label>
              <p className="text-xs text-muted-foreground mt-1">Select start and end periods for your report</p>
            </div>
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-foreground">Start Period</Label>
                  <span className="text-sm font-semibold text-[#0074C7] bg-[#0074C7]/10 px-2 py-1 rounded">
                    {startLabel}
                  </span>
                </div>
                <div className="relative">
                  <Slider
                    value={[periodRange[0]]}
                    onValueChange={(value) => setPeriodRange([value[0], periodRange[1]])}
                    max={maxPeriods}
                    step={1}
                    className="w-full [&>span:first-child]:h-1 [&>span:first-child]:bg-gray-300 [&>span:first-child]:rounded-full [&>span:first-child>span]:bg-[#0074C7] [&>span:first-child>span]:h-1 [&>span:first-child>span]:rounded-full [&>span:last-child]:!h-4 [&>span:last-child]:!w-4 [&>span:last-child]:!rounded-full [&>span:last-child]:!border-2 [&>span:last-child]:!border-[#0074C7] [&>span:last-child]:!bg-white [&>span:last-child]:!cursor-pointer [&>span:last-child]:hover:!scale-110 [&>span:last-child]:!transition-all [&>span:last-child]:!duration-200 [&>span:last-child]:!shadow-none [&>span:last-child]:!ring-0 [&>span:last-child]:!ring-offset-0 [&>span:last-child]:focus-visible:!ring-0 [&>span:last-child]:focus-visible:!ring-offset-0 [&>span:last-child]:focus-visible:!outline-none [&>span:last-child]:focus:!ring-0 [&>span:last-child]:focus:!ring-offset-0 [&>span:last-child]:!box-shadow-none"
                  />
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-foreground">End Period</Label>
                  <span className="text-sm font-semibold text-[#0074C7] bg-[#0074C7]/10 px-2 py-1 rounded">
                    {endLabel}
                  </span>
                </div>
                <div className="relative">
                  <Slider
                    value={[periodRange[1]]}
                    onValueChange={(value) => setPeriodRange([periodRange[0], value[0]])}
                    max={maxPeriods}
                    step={1}
                    className="w-full [&>span:first-child]:h-1 [&>span:first-child]:bg-gray-300 [&>span:first-child]:rounded-full [&>span:first-child>span]:bg-[#0074C7] [&>span:first-child>span]:h-1 [&>span:first-child>span]:rounded-full [&>span:last-child]:!h-4 [&>span:last-child]:!w-4 [&>span:last-child]:!rounded-full [&>span:last-child]:!border-2 [&>span:last-child]:!border-[#0074C7] [&>span:last-child]:!bg-white [&>span:last-child]:!cursor-pointer [&>span:last-child]:hover:!scale-110 [&>span:last-child]:!transition-all [&>span:last-child]:!duration-200 [&>span:last-child]:!shadow-none [&>span:last-child]:!ring-0 [&>span:last-child]:!ring-offset-0 [&>span:last-child]:focus-visible:!ring-0 [&>span:last-child]:focus-visible:!ring-offset-0 [&>span:last-child]:focus-visible:!outline-none [&>span:last-child]:focus:!ring-0 [&>span:last-child]:focus:!ring-offset-0 [&>span:last-child]:!box-shadow-none"
                  />
                </div>
              </div>
              {periodRange[0] >= periodRange[1] && (
                <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                  ⚠️ Start period must be before end period
                </div>

              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-6 border-t border-border bg-muted">
          <Button
            onClick={handleDownload}
            disabled={periodRange[0] >= periodRange[1]}
            className="flex-1 bg-[#0074C7] hover:bg-[#081D40] text-white disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200"
            size="lg"
          >
            <Download className="h-4 w-4 mr-2" />
            Download Excel
          </Button>
          <Button
            variant="outline"
            onClick={onClose}
            className="flex-1 border-[#0074C7] text-[#0074C7] hover:bg-[#0074C7]/5 transition-all duration-200"
            size="lg"
          >
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
} 