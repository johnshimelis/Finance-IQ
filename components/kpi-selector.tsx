import React, { useState, useMemo } from 'react'
import { acctClassData, getReclassifiedType } from './AccountReclassification'
import { Button } from '@/components/ui/button'
import { Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface MetricDefinition {
  id: string
  label: string
  description?: string
  category?: string
  unit?: string
}

interface SelectedMetric {
  id: string
  label: string
  chartType: "line" | "bar" | "area"
  favorite?: boolean
}

interface KPISelectorProps {
  metrics: MetricDefinition[]
  selectedMetrics: SelectedMetric[]
  onAddMetric: (id: string, label: string) => void
  onRemoveMetric: (id: string) => void
  searchTerm: string
  onSearchChange: (term: string) => void
}

// Group metrics by account classification type
const groupMetricsByClassification = (metrics: MetricDefinition[]) => {
  const groups: Record<string, MetricDefinition[]> = {}
  
  // Create groups for each account classification type
  acctClassData.forEach(classification => {
    if (!classification.Default) return
    groups[classification.Name] = []
  })
  
  // Add an "Other" group for metrics without a classification
  groups["Other"] = []
  
  // Sort metrics into groups
  metrics.forEach(metric => {
    const category = metric.category || "Other"
    if (groups[category]) {
      groups[category].push(metric)
    } 
    // else {
    //   groups["Other"].push(metric)
    // }
  })
  
  // Remove empty groups
  Object.keys(groups).forEach(key => {
    if (groups[key].length === 0) {
      delete groups[key]
    }
  })
  
  return groups
}

export default function KPISelector({
  metrics,
  selectedMetrics,
  onAddMetric,
  onRemoveMetric,
  searchTerm,
  onSearchChange
}: KPISelectorProps) {
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    Income: true,
    "Cost of Goods Sold": true,
    "Operating Expenses": true
  })
  
  // Filter metrics based on search term
  const filteredMetrics = useMemo(() => {
    if (!searchTerm) return metrics
    
    return metrics.filter(metric => 
      metric.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      metric.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      metric.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      metric.id.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [metrics, searchTerm])
  
  // Group metrics by classification
  const groupedMetrics = useMemo(() => {
    return groupMetricsByClassification(filteredMetrics)
  }, [filteredMetrics])
  
  // Toggle expansion of a group
  const toggleGroup = (group: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [group]: !prev[group]
    }))
  }
  
  return (
    <div className="w-full bg-card shadow-lg rounded-md border overflow-hidden">
      {/* Search Box */}
      <div className="p-3 border-b">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search for a metric or KPI"
            className="pl-8 h-9"
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>
      
      {/* Help text */}
      <div className="px-4 py-2 bg-blue-50 dark:bg-blue-900/20 border-b">
        <p className="text-xs text-blue-700">
          Metrics are organized based on your account classifications. Select metrics to visualize in the dashboard.
        </p>
      </div>
      
      {/* Display empty state if no metrics match search */}
      {Object.keys(groupedMetrics).length === 0 && (
        <div className="py-8 px-4 text-center">
          <p className="text-muted-foreground">No metrics match your search criteria</p>
          {searchTerm && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => onSearchChange('')}
              className="mt-2"
            >
              Clear search
            </Button>
          )}
        </div>
      )}
      
      {/* Metrics grouped by classification */}
      <div className="max-h-[400px] overflow-y-auto">
        {Object.entries(groupedMetrics).map(([group, groupMetrics]) => (
          <div key={group} className="border-b last:border-b-0">
            {/* Group Header */}
            <button 
              className="w-full p-4 text-left flex items-center justify-between hover:bg-muted"
              onClick={() => toggleGroup(group)}
            >
              <div className="flex items-center">
                <span className="font-medium text-foreground">{group}</span>
                <span className="ml-2 text-xs bg-secondary text-muted-foreground rounded-full px-2 py-0.5">
                  {groupMetrics.length}
                </span>
              </div>
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                width="20" 
                height="20" 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2" 
                strokeLinecap="round" 
                strokeLinejoin="round"
                className={`text-muted-foreground transition-transform ${expandedGroups[group] ? 'rotate-90' : ''}`}
              >
                <path d="M9 18l6-6-6-6"/>    
              </svg>
            </button>
            
            {/* Group Metrics */}
            {expandedGroups[group] && (
              <div className="px-4 pb-3 pt-1">
                {groupMetrics.map((metric) => {
                  const isSelected = selectedMetrics.some((m) => m.id === metric.id)
                  return (
                    <TooltipProvider key={metric.id}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            className={`w-full text-left py-2 px-3 rounded-md text-sm mb-1 transition-colors flex items-center justify-between ${
                              isSelected ? 'bg-primary-50 text-primary-600 font-medium' : 'hover:bg-secondary'
                            }`}
                            onClick={() => {
                              if (isSelected) {
                                onRemoveMetric(metric.id)
                              } else {
                                onAddMetric(metric.id, metric.label)
                              }
                            }}
                          >
                            <span>{metric.label}</span>
                            {isSelected ? (
                              <svg className="h-4 w-4 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                              </svg>
                            ) : (
                              <svg className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                              </svg>
                            )}
                          </button>
                        </TooltipTrigger>
                        {metric.description && (
                          <TooltipContent side="right" className="max-w-xs">
                            <div>
                              <p className="font-medium">{metric.label}</p>
                              <p className="text-sm text-muted-foreground mt-1">{metric.description}</p>
                              {metric.unit && (
                                <p className="text-xs text-muted-foreground mt-1">
                                  Unit: {metric.unit === 'currency' ? 'Currency (USD)' : metric.unit}
                                </p>
                              )}
                            </div>
                          </TooltipContent>
                        )}
                      </Tooltip>
                    </TooltipProvider>
                  )
                })}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
} 