import React from 'react'
import { Button } from '@/components/ui/button'
import { Download, RefreshCw } from 'lucide-react'
import { FeedbackButton } from '@/components/ui/feedback-button'
import ScenariosDropdown from './ScenariosDropdown'

interface ForecastHeaderProps {
  isLoading: boolean
  onRefresh: () => void
  onExport: () => void
  onScenarioSelect: (scenario: string) => void
  selectedScenario?: string
  onReforecast?: () => void
  hasFinancialData?: boolean
  isReforecasting?: boolean
}

export default function ForecastHeader({
  isLoading,
  onRefresh,
  onExport,
  onScenarioSelect,
  selectedScenario = 'base-case',
  onReforecast,
  hasFinancialData = false,
  isReforecasting = false
}: ForecastHeaderProps) {
  return (
    <div className="sticky top-0 z-30 bg-gray-50 border-b border-gray-200 p-8 pb-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold text-gray-900">Forecast</h1>
          <FeedbackButton 
            feedbackType="component"
            targetId="forecast-tool"
            targetName="Financial Forecasting Tool"
            variant="outline"
            size="sm"
            iconOnly
          />
        </div>
        <div className="flex items-center gap-4">
          {hasFinancialData && onReforecast && isReforecasting &&(
            <Button 
              onClick={onReforecast}
              disabled={isLoading || isReforecasting}
              className="flex items-center px-4 py-2 text-sm  bg-[#0074C7]  text-white rounded-md  disabled:opacity-50 transition-colors"
              size="lg"
            >
              {isReforecasting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  forecasting...
                </>
              ) : (
                <>

                </>
              )}
            </Button>
          )}
          <Button 
            onClick={onExport}
            className="flex items-center px-4 py-2 text-sm border border-slate-300 rounded-md hover:bg-slate-50 text-slate-700 transition-colors"
            size="lg"
          >
            <Download className="h-4 w-4 mr-2" /> 
            Export
          </Button>
          <button
            onClick={onRefresh}
            disabled={isLoading}
            className="px-3 py-1 text-sm bg-[#0074C7] text-white rounded hover:bg-[#081D40] disabled:opacity-50 flex items-center transition-all duration-300 ease-in-out transform hover:scale-105"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Refreshing...  
              </>
            ) : (
              <>
                <svg className="w-3 h-3 mr-1 transition-transform duration-300 group-hover:rotate-180" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </>
            )}
          </button>
          <ScenariosDropdown onScenarioSelect={onScenarioSelect} selectedScenario={selectedScenario} />
        </div>
      </div>
    </div>
  )
} 