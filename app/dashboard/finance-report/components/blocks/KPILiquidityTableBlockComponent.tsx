import React, { useState, useEffect } from 'react'
import { KPILiquidityTableBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Trash2, GripVertical, Edit, X, Calendar, TrendingUp, Table } from 'lucide-react'
import KPILiquidityTableSection from '../sections/KPILiquidityTableSection'
import { type SelectedPeriod } from '../../utils/financialDataService'
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Permissions } from '../../types/permissions'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { format } from "date-fns"
import { useFinanceData } from '../../contexts/FinanceDataContext'
import { createPortal } from 'react-dom'

interface KPILiquidityTableBlockComponentProps {
  permissions: Permissions | null;
  loggedIn?: boolean
  block: KPILiquidityTableBlock
  onUpdate: (block: KPILiquidityTableBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  reportData: any
  onContentChange: (field: string, value: string) => void
  financialData: any
  selectedPeriod: SelectedPeriod
  isEditSidebarOpen?: boolean
  onEditSidebarChange?: (isOpen: boolean) => void
}

interface MetricConfig {
  id: string
  label: string
  enabled: boolean
}

// Custom Switch component with visible thumb
const CustomSwitch = ({ checked, onCheckedChange }: { checked: boolean; onCheckedChange: (checked: boolean) => void }) => {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`relative h-6 w-12 rounded-full cursor-pointer transition-colors ${checked ? 'bg-green-50 dark:bg-green-900/200' : 'bg-secondary'}`}
      onClick={() => onCheckedChange && onCheckedChange(!checked)}
    >
      <span className="sr-only">{checked ? 'On' : 'Off'}</span>
      <span
        className={`block absolute top-1 w-4 h-4 bg-white rounded-full shadow-md transition-transform duration-200 ${checked ? 'translate-x-6' : 'translate-x-1'}`}
      />
    </button>
  )
}

export default function KPILiquidityTableBlockComponent({
  permissions,
  loggedIn = true,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDrop,
  isDragging = false,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod,
  isEditSidebarOpen = false,
  onEditSidebarChange
}: KPILiquidityTableBlockComponentProps) {
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false)

  // Get financial data context at the top level
  const { financialData: contextFinancialData } = useFinanceData()
  const canEdit = permissions?.canEdit;
  // Initialize with default values - liquidity ratios
  const getDefaultMetrics = () => [
    {
      id: 'currentRatio',
      label: 'Current Ratio',
      enabled: block.tableConfig?.metricsToShow?.includes('currentRatio') !== false
    },
    {
      id: 'quickRatio',
      label: 'Quick Ratio',
      enabled: block.tableConfig?.metricsToShow?.includes('quickRatio') !== false
    },
    {
      id: 'cashRatio',
      label: 'Cash Ratio',
      enabled: block.tableConfig?.metricsToShow?.includes('cashRatio') !== false
    }
  ]

  const [previewData, setPreviewData] = useState(() => {
    // Get chronologically sorted months for proper date range
    const getChronologicalMonths = () => {
      if (!contextFinancialData) return []

      return Object.keys(contextFinancialData)
        .filter(key => {
          const parts = key.split('-')
          return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
        })
        .map(key => {
          const [monthName, year] = key.split('-')
          const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                             'july', 'august', 'september', 'october', 'november', 'december']
          const monthIndex = monthNames.indexOf(monthName.toLowerCase())

          if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
            return null
          }

          const date = new Date(parseInt(year), monthIndex)
          return { key, date }
        })
        .filter(item => item !== null)
        .sort((a, b) => a!.date.getTime() - b!.date.getTime())
        .map(item => item!.key)
    }

    const availableMonths = getChronologicalMonths()

    return {
      title: block.title || 'KPI Liquidity Table',
      description: block.description || 'Liquidity metrics and data table',
      dateRange: {
        startMonth: block.tableConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ''),
        endMonth: block.tableConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : '')
      },
      frequency: 'month',
      metrics: getDefaultMetrics()
    }
  })

  // Use external sidebar state if provided, otherwise use local state
  const editSidebarOpen = onEditSidebarChange ? isEditSidebarOpen : localEditSidebarOpen
  const setEditSidebarOpen = onEditSidebarChange ? onEditSidebarChange : setLocalEditSidebarOpen

  // Update preview data when block changes
  useEffect(() => {
    // Get chronologically sorted months for proper date range
    const getChronologicalMonths = () => {
      if (!contextFinancialData) return []

      return Object.keys(contextFinancialData)
        .filter(key => {
          const parts = key.split('-')
          return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
        })
        .map(key => {
          const [monthName, year] = key.split('-')
          const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                             'july', 'august', 'september', 'october', 'november', 'december']
          const monthIndex = monthNames.indexOf(monthName.toLowerCase())

          if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
            return null
          }

          const date = new Date(parseInt(year), monthIndex)
          return { key, date }
        })
        .filter(item => item !== null)
        .sort((a, b) => a!.date.getTime() - b!.date.getTime())
        .map(item => item!.key)
    }
    
    const availableMonths = getChronologicalMonths()
    
    setPreviewData({
      title: block.title || 'KPI Liquidity Table',
      description: block.description || 'Liquidity metrics and data table',
      dateRange: {
        startMonth: block.tableConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ''),
        endMonth: block.tableConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : '')
      },
      frequency: 'month',
      metrics: getDefaultMetrics()
    })
  }, [block])

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEditSidebarOpen(true)
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDelete(block.id)
  }

  const handleSaveEdit = () => {
    // Update the block with the preview data
    const enabledMetrics = previewData.metrics.filter(m => m.enabled)
    onUpdate({
      ...block,
      title: previewData.title,
      description: previewData.description,
      tableConfig: {
        dateRange: previewData.dateRange,
        metricsToShow: enabledMetrics.map(m => m.id)
      }
    })
    
    setEditSidebarOpen(false)
  }

  const handleCancelEdit = () => {
    // Reset preview data to match the block
    // Get chronologically sorted months for proper date range
    const getChronologicalMonths = () => {
      if (!contextFinancialData) return []
      
      return Object.keys(contextFinancialData)
        .filter(key => {
          const parts = key.split('-')
          return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
        })
        .map(key => {
          const [monthName, year] = key.split('-')
          const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                             'july', 'august', 'september', 'october', 'november', 'december']
          const monthIndex = monthNames.indexOf(monthName.toLowerCase())
          
          if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
            return null
          }
          
          const date = new Date(parseInt(year), monthIndex)
          return { key, date }
        })
        .filter(item => item !== null)
        .sort((a, b) => a!.date.getTime() - b!.date.getTime())
        .map(item => item!.key)
    }
    
    const availableMonths = getChronologicalMonths()
    
    setPreviewData({
      title: block.title || 'KPI Liquidity Table',
      description: block.description || 'Liquidity metrics and data table',
      dateRange: {
        startMonth: block.tableConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ''),
        endMonth: block.tableConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : '')
      },
      frequency: 'month',
      metrics: getDefaultMetrics()
    })
    
    setEditSidebarOpen(false)
  }

  // Helper to update preview data
  const updatePreviewData = (field: string, value: any) => {
    setPreviewData(prev => ({ ...prev, [field]: value }))
  }

  // Helper to update a specific metric
  const updateMetric = (metricId: string, updates: Partial<MetricConfig>) => {
    setPreviewData(prev => ({
      ...prev,
      metrics: prev.metrics.map(m => m.id === metricId ? { ...m, ...updates } : m)
    }))
  }

  // Get available months from financial data
  const getAvailableMonths = () => {
    if (!contextFinancialData) return []
    
    // Get chronologically sorted months
    return Object.keys(contextFinancialData)
      .filter(key => {
        // Filter for month-year format keys like "january-2023"
        const parts = key.split('-')
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
      })
      .map(key => {
        const [monthName, year] = key.split('-')
        const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                           'july', 'august', 'september', 'october', 'november', 'december']
        const monthIndex = monthNames.indexOf(monthName.toLowerCase())
        
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
          return null
        }
        
        // Create a date object for sorting
        const date = new Date(parseInt(year), monthIndex)
        return { 
          key, 
          date,
          display: `${monthName.charAt(0).toUpperCase() + monthName.slice(1)} ${year}`,
          monthName: monthName.charAt(0).toUpperCase() + monthName.slice(1),
          year
        }
      })
      .filter(item => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime())
      .map(item => item!)
  }

  // Get table config from preview data
  const getPreviewTableConfig = () => {
    const enabledMetrics = previewData.metrics.filter(m => m.enabled)
    return {
      metricsToShow: enabledMetrics.map(m => m.id),
      dateRange: previewData.dateRange
    }
  }

  // Function to render sidebar outside of any wrapper elements
  const renderSidebar = () => {
    if (!editSidebarOpen) return null;
    
    return createPortal(
      <>
        {/* Backdrop overlay */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={handleCancelEdit}
        />
        
        {/* Right Sidebar */}
        <div className="fixed top-0 right-0 h-full w-80 bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-foreground">Table Settings</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancelEdit}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-6 space-y-8">
              {/* Table Title */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">Title</Label>
                <Input
                  value={previewData.title}
                  onChange={(e) => updatePreviewData('title', e.target.value)}
                  placeholder="Table title"
                  className="h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Metrics */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-foreground">Metrics</Label>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                    {previewData.metrics.filter(m => m.enabled).length} of {previewData.metrics.length} selected
                  </span>
                </div>
                
                <div className="space-y-4">
                  {previewData.metrics.map((metric) => (
                    <div key={metric.id} className={`p-4 border rounded-lg transition-all ${
                      metric.enabled 
                        ? 'border-border bg-white' 
                        : 'border-gray-100 bg-muted/50'
                    }`}>
                      {/* Metric Header */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-6 h-6 rounded bg-blue-50 dark:bg-blue-900/200 border border-border" />
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              {metric.label}
                            </div>
                            <div className="text-xs text-muted-foreground">Liquidity metric</div>
                          </div>
                        </div>
                        {/* Custom iOS-style Toggle */}
                        <button
                          onClick={() => updateMetric(metric.id, { enabled: !metric.enabled })}
                          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                            metric.enabled 
                              ? 'bg-green-50 dark:bg-green-900/200' 
                              : 'bg-gray-400'
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                              metric.enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="h-px bg-secondary" />

              {/* Date Range */}
              <div className="space-y-4">
                <Label className="text-sm font-medium text-foreground">Date Range</Label>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">From</Label>
                    <Select
                      value={previewData.dateRange.startMonth || ''}
                      onValueChange={(value) => updatePreviewData('dateRange', {
                        ...previewData.dateRange,
                        startMonth: value
                      })}
                    >
                      <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="Start month" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-border shadow-lg max-h-[200px] overflow-y-auto">
                        <div className="sticky top-0 p-2 bg-white border-b border-gray-100">
                          <input
                            type="text"
                            placeholder="Search months..."
                            className="w-full px-2 py-1 text-xs border border-border rounded focus:outline-none focus:border-blue-500"
                            onChange={(e) => {
                              // Filter logic will be handled by the search
                              const searchTerm = e.target.value.toLowerCase()
                              const items = document.querySelectorAll('[data-month-item]')
                              items.forEach(item => {
                                const text = item.textContent?.toLowerCase() || ''
                                if (text.includes(searchTerm)) {
                                  (item as HTMLElement).style.display = 'block'
                                } else {
                                  (item as HTMLElement).style.display = 'none'
                                }
                              })
                            }}
                          />
                        </div>
                        {availableMonths.map((month) => (
                          <SelectItem 
                            key={month.key} 
                            value={month.key}
                            className="bg-white hover:bg-blue-50 dark:bg-blue-900/20 focus:bg-blue-50 dark:bg-blue-900/20 cursor-pointer"
                            data-month-item
                          >
                            {month.display}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground uppercase tracking-wide">To</Label>
                    <Select
                      value={previewData.dateRange.endMonth || ''}
                      onValueChange={(value) => updatePreviewData('dateRange', {
                        ...previewData.dateRange,
                        endMonth: value
                      })}
                    >
                      <SelectTrigger className="h-9 text-sm border-border bg-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="End month" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-border shadow-lg max-h-[200px] overflow-y-auto">
                        <div className="sticky top-0 p-2 bg-white border-b border-gray-100">
                          <input
                            type="text"
                            placeholder="Search months..."
                            className="w-full px-2 py-1 text-xs border border-border rounded focus:outline-none focus:border-blue-500"
                            onChange={(e) => {
                              // Filter logic will be handled by the search
                              const searchTerm = e.target.value.toLowerCase()
                              const items = document.querySelectorAll('[data-month-item-end]')
                              items.forEach(item => {
                                const text = item.textContent?.toLowerCase() || ''
                                if (text.includes(searchTerm)) {
                                  (item as HTMLElement).style.display = 'block'
                                } else {
                                  (item as HTMLElement).style.display = 'none'
                                }
                              })
                            }}
                          />
                        </div>
                        {availableMonths.map((month) => (
                          <SelectItem 
                            key={month.key} 
                            value={month.key}
                            className="bg-white hover:bg-blue-50 dark:bg-blue-900/20 focus:bg-blue-50 dark:bg-blue-900/20 cursor-pointer"
                            data-month-item-end
                          >
                            {month.display}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {/* Data range info and quick actions */}
                {availableMonths.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs text-muted-foreground bg-muted px-3 py-2 rounded">
                      📊 Data available: {availableMonths[0].display} — {availableMonths[availableMonths.length - 1].display}
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => updatePreviewData('dateRange', {
                          startMonth: availableMonths[0].key,
                          endMonth: availableMonths[availableMonths.length - 1].key
                        })}
                        className="text-xs px-2 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-100 transition-colors"
                      >
                        Full Range
                      </button>
                      <button
                        onClick={() => {
                          // Get the last 6 months of data
                          const lastSixMonths = availableMonths.slice(-6);
                          if (lastSixMonths.length > 0) {
                            updatePreviewData('dateRange', {
                              startMonth: lastSixMonths[0].key,
                              endMonth: lastSixMonths[lastSixMonths.length - 1].key
                            });
                          }
                        }}
                        className="text-xs px-2 py-1 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded hover:bg-green-100 transition-colors"
                      >
                        Last 6 Months
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="border-t border-gray-100 p-6">
            <div className="flex space-x-3">
              <Button 
                onClick={handleSaveEdit}
                className="flex-1 h-9 bg-green-600 hover:bg-green-700 text-white text-sm font-medium"
              >
                Apply
              </Button>
              <Button 
                variant="outline" 
                onClick={handleCancelEdit}
                className="flex-1 h-9 text-sm font-medium border-border text-foreground hover:bg-muted"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      </>,
      document.body
    );
  };

  const availableMonths = getAvailableMonths()

  // Function to handle data updates from the section
  const handleDataUpdate = React.useCallback((tableData: any[]) => {
    const prev = block.tableData ?? []
    try {
      if (JSON.stringify(prev) === JSON.stringify(tableData)) return
    } catch {}
    // Always update the block when data changes to ensure it is saved
    onUpdate({ ...block, tableData })
  }, [block, onUpdate])

  // Ensure data is saved to the block when it's first created and has no saved data
  React.useEffect(() => {
    if (block.tableData && block.tableData.length > 0) {
      console.log('KPI Liquidity Table: Block already has saved data:', block.tableData.length, 'data points')
      return;
    }
    
    // If no saved data, trigger a data update to initialize the block
    if (contextFinancialData && Object.keys(contextFinancialData).length > 0) {
      console.log('KPI Liquidity Table: Initializing block with calculated data')
      // The section will calculate and send data via handleDataUpdate
    }
  }, [block.tableData, contextFinancialData])

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // For owners: shows new period data when available, falls back to saved data
  // For invited users: always shows saved data
  const rowsToRender = React.useMemo(() => {
    const isOwner = permissions?.canEdit;
    const hasSavedData = block.tableData && block.tableData.length > 0;
    const hasFinancialData = !!contextFinancialData;
    
    // For owners: use new data if available, otherwise fall back to saved data
    // For invited users: always use saved data since they don't have financial data access
    if (isOwner && hasFinancialData) {
      console.log('KPI Liquidity Table: Using calculated data for new period');
      return null; // Let the section calculate new data
    } else if (hasSavedData) {
      console.log('KPI Liquidity Table: Using saved data');
      return block.tableData;
    } else {
      console.log('KPI Liquidity Table: No data available');
      return null; // Let the section calculate new data
    }
  }, [block.tableData, permissions, contextFinancialData]);

  return (
    <>
      <div
        className={`group relative rounded-lg border bg-white transition-all duration-200 ${
          isSelected ? 'ring-2 ring-blue-500 border-blue-200 dark:border-blue-800' : 'border-border hover:border-border'
        } ${isDragging ? 'opacity-50' : ''}`}
        onClick={onSelect}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDrop={onDrop}
        draggable
      >
        {/* Header with controls */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
              <Table className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div>
              <h3 className="font-medium text-foreground">KPI Liquidity Table</h3>
              <p className="text-sm text-muted-foreground">Liquidity metrics and data</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">

            {loggedIn && canEdit &&
            <div>
            <Button variant="ghost" size="sm" onClick={handleEdit}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
            <div className="cursor-move">
              <GripVertical className="h-4 w-4 text-muted-foreground" />
            </div>
            </div>
             }
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          <KPILiquidityTableSection
            loggedIn={loggedIn}
            canEdit={canEdit || false}
            title={block.title || 'KPI Liquidity Table'}
            description={block.description || 'Liquidity metrics and data table'}
            reportData={reportData}
            onContentChange={onContentChange}
            financialData={financialData}
            chartData={[]}
            selectedPeriod={selectedPeriod}
            tableConfig={getPreviewTableConfig()}
            onDataUpdate={handleDataUpdate}
            savedTableData={rowsToRender || undefined}
          />
        </div>
      </div>

      {/* Render sidebar using portal */}
      {renderSidebar()}
    </>
  )
} 