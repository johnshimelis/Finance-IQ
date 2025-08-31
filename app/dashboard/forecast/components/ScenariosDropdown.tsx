"use client"

import React, { useState, useRef, useEffect } from 'react'
import { ChevronDown } from 'lucide-react'

interface ScenariosDropdownProps {
  onScenarioSelect: (scenario: string) => void
  selectedScenario?: string
}

// Scenario configuration with impact factors
export const SCENARIO_CONFIG = {
  'best-case': {
    label: 'Best Case Scenario',
    description: 'Optimistic projections with aggressive growth',
    impact: {
      revenueGrowth: 1.25, // 25% higher than base
      costReduction: 0.85, // 15% lower than base
      collectionDays: 30, // Faster collections
      paymentDays: 45, // Slower payments
      growthRate: 1.3, // 30% higher growth rates
      marketExpansion: 1.2 // 20% market expansion
    }
  },
  'worst-case': {
    label: 'Worst Case Scenario',
    description: 'Conservative projections with risk factors',
    impact: {
      revenueGrowth: 0.75, // 25% lower than base
      costIncrease: 1.15, // 15% higher than base
      collectionDays: 90, // Slower collections
      paymentDays: 30, // Faster payments
      growthRate: 0.7, // 30% lower growth rates
      marketContraction: 0.8 // 20% market contraction
    }
  },
  '120-day-collection': {
    label: '120 Day Collection',
    description: 'Extended payment terms scenario',
    impact: {
      collectionDays: 120, // 120 days average collection
      cashFlowImpact: 0.8, // 20% cash flow reduction
      workingCapital: 1.3, // 30% higher working capital needs
      badDebt: 1.1 // 10% higher bad debt allowance
    }
  },
  '60-day-collection': {
    label: '60 Day Collection',
    description: 'Optimized payment terms scenario',
    impact: {
      collectionDays: 60, // 60 days average collection
      cashFlowImpact: 1.2, // 20% cash flow improvement
      workingCapital: 0.9, // 10% lower working capital needs
      badDebt: 0.95 // 5% lower bad debt allowance
    }
  },
  'base-case': {
    label: 'Base Case Scenario',
    description: 'Standard projections based on current trends',
    impact: {
      revenueGrowth: 1.0, // No change from base
      costChange: 1.0, // No change from base
      collectionDays: 60, // Standard collection terms
      paymentDays: 30, // Standard payment terms
      growthRate: 1.0, // Standard growth rates
      marketStability: 1.0 // Stable market conditions
    }
  }
}


export default function ScenariosDropdown({ onScenarioSelect, selectedScenario = 'base-case' }: ScenariosDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const scenarios = [
    { value: 'base-case', label: 'Base Case Scenario', description: "Standard projections based on current trends" },
    { value: 'best-case', label: 'Best Case Scenario', description: "Optimistic projections with aggressive growth" },
    { value: 'worst-case', label: 'Worst Case Scenario', description: "Conservative projections with risk factors" },
    { value: '120-day-collection', label: '120 Day Collection', description: "Extended payment terms scenario" },
    { value: '60-day-collection', label: '60 Day Collection', description: "Optimized payment terms scenario" }
  ]

  const handleScenarioSelect = (scenario: string) => {
    onScenarioSelect(scenario)
    setIsOpen(false)
  }

  const getSelectedScenarioConfig = () => {
    // Ensure selectedScenario is a valid key
    if (!selectedScenario || !SCENARIO_CONFIG[selectedScenario as keyof typeof SCENARIO_CONFIG]) {
      console.warn('⚠️ Invalid selectedScenario:', selectedScenario, 'falling back to base-case')
      return SCENARIO_CONFIG['base-case']
    }
    
    return SCENARIO_CONFIG[selectedScenario as keyof typeof SCENARIO_CONFIG]
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="action action-button action-button--icon p-2 rounded-md hover:bg-secondary transition-colors flex items-center gap-2"
        title="Scenarios"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5 text-muted-foreground"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
        <span className="text-sm font-medium text-foreground">
          {getSelectedScenarioConfig().label}
        </span>
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </button>
      {isOpen && (
        <div className="absolute top-full right-0 mt-1 w-64 bg-white border border-border rounded-md shadow-lg z-[9999]">
          <div className="py-1">
            {scenarios.map((scenario) => (
              <button
                key={scenario.value}
                onClick={() => handleScenarioSelect(scenario.value)}
                className={`w-full text-left px-3 py-3 hover:bg-muted transition-colors text-foreground ${
                  selectedScenario === scenario.value ? 'bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-500' : ''
                }`}
              >
                <div className="font-semibold text-sm text-foreground mb-1">{scenario.label}</div>
                <div className="text-xs text-muted-foreground">{scenario.description}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
} 
