import React, { useState, useEffect, useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  Area,
  AreaChart,
  ComposedChart,
  ReferenceLine
} from 'recharts'
import { Settings, X, Edit2, Calendar, ChevronDown, Trash2, BarChart3, TrendingUp } from 'lucide-react'
import { KPIEfficiencyChartBlock } from '../../types/blocks'
import { cn } from '@/lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { format } from 'date-fns'
import { Calendar as CalendarComponent } from '@/components/ui/calendar'
import { type SelectedPeriod, getChronologicalMonths } from '../../utils/financialDataService'
import { useFinanceData } from '../../contexts/FinanceDataContext'
import { calculateEfficiencyMetrics } from '@/app/dashboard/utils/efficiencyUtils'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Permissions } from '../../types/permissions'
import {
  GripVertical,
} from "lucide-react"
import { createPortal } from 'react-dom'
import EditableContent from '@/app/components/blocks/EditableContent'

interface KPIEfficiencyChartBlockComponentProps {
  permissions: Permissions | null;
  block: KPIEfficiencyChartBlock
  onUpdate: (block: KPIEfficiencyChartBlock) => void
  onDelete: (blockId: string) => void
  isSelected?: boolean
  onSelect?: () => void
  onDragStart?: (e: React.DragEvent) => void
  onDragOver?: (e: React.DragEvent) => void
  onDragEnter?: (e: React.DragEvent) => void
  onDragLeave?: (e: React.DragEvent) => void
  onDrop?: (e: React.DragEvent) => void
  isDragging?: boolean
  isDropTarget?: boolean
  isInColumn?: boolean
  reportData?: any
  onContentChange?: (field: string, value: string) => void
  financialData?: any
  selectedPeriod?: any
  isEditSidebarOpen?: boolean
  onEditSidebarChange?: (isOpen: boolean) => void
  loggedIn?: boolean
}

interface MetricConfig {
  id: string
  label: string
  enabled: boolean
  chartType: 'line' | 'bar' | 'area'
  color: string
}

// Available chart colors - Blue-Green theme for KPI Efficiency
const chartColors = [
  { value: '#3b82f6', label: 'Blue 500', color: '#3b82f6' },
  { value: '#2563eb', label: 'Blue 600', color: '#2563eb' },
  { value: '#10b981', label: 'Emerald 500', color: '#10b981' },
  { value: '#059669', label: 'Emerald 600', color: '#059669' },
  { value: '#0d9488', label: 'Teal 600', color: '#0d9488' },
  { value: '#14b8a6', label: 'Teal 500', color: '#14b8a6' },
  { value: '#0891b2', label: 'Cyan 600', color: '#0891b2' },
  { value: '#0ea5e9', label: 'Sky 500', color: '#0ea5e9' },
  { value: '#4ade80', label: 'Green 400', color: '#4ade80' },
  { value: '#22c55e', label: 'Green 500', color: '#22c55e' },
  { value: '#16a34a', label: 'Green 600', color: '#16a34a' },
  { value: '#15803d', label: 'Green 700', color: '#15803d' },
]

// Chart type options with icons
const chartTypeOptions = [
  { value: 'line', label: 'Line', icon: TrendingUp },
  { value: 'bar', label: 'Bar', icon: BarChart3 },
  { value: 'area', label: 'Area', icon: AreaChart },
]

export default function KPIEfficiencyChartBlockComponent({
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected,
  onSelect,
  onDragStart,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDrop,
  isDragging,
  isDropTarget,
  isInColumn,
  reportData,
  onContentChange,
  financialData,
  selectedPeriod,
  isEditSidebarOpen,
  onEditSidebarChange,
  loggedIn = true
}: KPIEfficiencyChartBlockComponentProps) {
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false)
  const editSidebarOpen = onEditSidebarChange ? isEditSidebarOpen : localEditSidebarOpen
  const setEditSidebarOpen = onEditSidebarChange ? onEditSidebarChange : setLocalEditSidebarOpen
  const canEdit = permissions?.canEdit;
  // Get financial data context at the top level
  const { financialData: contextFinancialDataFromHook } = useFinanceData()

  // Use prop financialData if provided (from dashboard), otherwise use context (from report)
  const contextFinancialData = financialData || contextFinancialDataFromHook

  // Get chronologically sorted months using the utility function
  const availableMonths = useMemo(() =>
    getChronologicalMonths(contextFinancialData),
    [contextFinancialData]
  )

  // Initialize with default values - efficiency metrics - MOVED TO TOP
  const getDefaultMetrics = () => [
    {
      id: 'assetTurnover',
      label: 'Asset Turnover',
      enabled: true, // Always enabled by default
      chartType: (block.chartConfig?.metricsConfig?.assetTurnover?.chartType || 'line') as 'line' | 'bar' | 'area',
      color: block.chartConfig?.metricsConfig?.assetTurnover?.color || '#3b82f6'
    },
    {
      id: 'returnOnEquity',
      label: 'Return on Equity (%)',
      enabled: true, // Always enabled by default
      chartType: (block.chartConfig?.metricsConfig?.returnOnEquity?.chartType || 'line') as 'line' | 'bar' | 'area',
      color: block.chartConfig?.metricsConfig?.returnOnEquity?.color || '#10b981'
    }
  ]

  const [previewData, setPreviewData] = useState(() => ({
    title: block.title || 'KPI Efficiency Analysis',
    description: block.description || 'Efficiency metrics and trends over time',
    showLegend: block.chartConfig?.showLegend ?? true,
    showGrid: block.chartConfig?.showGrid ?? true,
    dateRange: {
      startMonth: block.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0].key : ''),
      endMonth: block.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1].key : '')
    },
    frequency: 'month',
    metrics: getDefaultMetrics()
  }))

  // Update preview data when block changes
  useEffect(() => {
    if (editSidebarOpen) return;
    if (!block.id) return
    
    setPreviewData(prev => ({
      ...prev,
      title: block.title || 'KPI Efficiency Analysis',
      description: block.description || 'Efficiency metrics and trends over time',
      showLegend: block.chartConfig?.showLegend !== false,
      showGrid: block.chartConfig?.showGrid !== false,
      dateRange: {
        startMonth: block.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0].key : ''),
        endMonth: block.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1].key : '')
      },
      metrics: getDefaultMetrics()
    }))
  }, [block.id, block.title, block.description, block.chartConfig, availableMonths, editSidebarOpen])

  // Helper to parse month-year key format
  const parseMonthYearKey = (key: string) => {
    const [monthName, year] = key.split('-')
    const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 
                       'july', 'august', 'september', 'october', 'november', 'december']
    const monthIndex = monthNames.indexOf(monthName.toLowerCase())
    
    if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
      return null
    }
    
    return {
      monthName: monthName.charAt(0).toUpperCase() + monthName.slice(1),
      year: parseInt(year),
      date: new Date(parseInt(year), monthIndex)
    }
  }

  // Get data for the selected date range
  const getFilteredData = () => {
    if (!contextFinancialData) return []
    
    const startMonth = previewData.dateRange.startMonth
    const endMonth = previewData.dateRange.endMonth
    
    if (!startMonth || !endMonth) return []
    
    // Get all month keys and sort them chronologically
    const allMonths = Object.keys(contextFinancialData)
      .filter(key => {
        const parts = key.split('-')
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]))
      })
      .map(key => {
        const parsed = parseMonthYearKey(key)
        return parsed ? { key, ...parsed } : null
      })
      .filter(item => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime())
    
    // Find start and end indices
    const startIndex = allMonths.findIndex(item => item!.key === startMonth)
    const endIndex = allMonths.findIndex(item => item!.key === endMonth)
    
    if (startIndex === -1 || endIndex === -1) return []
    
    // Return the filtered range
    return allMonths.slice(startIndex, endIndex + 1).map(item => item!)
  }

  // Calculate efficiency metrics for each month in the range
  const chartDataPoints = useMemo(() => {
    const filteredData = getFilteredData()
  
    return filteredData.map((monthInfo, index) => {
      // Pass raw data directly like KPI dashboard does (no filtering/transformation)
      const currentPeriodData = contextFinancialData?.[monthInfo.key] || []

      // Get previous month data for comparison (like in KPI dashboard)
      let previousPeriodData: any[] = []
      if (index > 0) {
        const prevMonthInfo = filteredData[index - 1]
        previousPeriodData = contextFinancialData?.[prevMonthInfo.key] || []
      }

      // Call with both current and previous data exactly like KPI dashboard
      const metrics = calculateEfficiencyMetrics(currentPeriodData, previousPeriodData)

      return {
        month: monthInfo.monthName,
        year: monthInfo.year,
        period: `${monthInfo.monthName} ${monthInfo.year}`,
        assetTurnover: metrics.assetTurnover || 0,
        returnOnEquity: metrics.returnOnEquity || 0,
        // Store formatted values for display (like KPI dashboard)
        assetTurnoverFormatted: metrics.assetTurnoverFormatted,
        returnOnEquityFormatted: metrics.returnOnEquityFormatted
      }
    })
  }, [contextFinancialData, previewData.dateRange])

  // Data persistence logic - capture chart data for persistence
  React.useEffect(() => {
    if (chartDataPoints && chartDataPoints.length > 0) {
      // Always save the current calculated data
      const updatedBlock = {
        ...block,
        chartData: chartDataPoints
      }
      
      // Only update if the data has actually changed
      if (JSON.stringify(block.chartData) !== JSON.stringify(chartDataPoints)) {
        onUpdate(updatedBlock)
      }
    }
  }, [chartDataPoints, block, onUpdate])

  // Ensure data is saved to the block when it's first created and has no saved data
  React.useEffect(() => {
    if (chartDataPoints && chartDataPoints.length > 0 && 
        (!block.chartData || block.chartData.length === 0)) {
      const updatedBlock = {
        ...block,
        chartData: chartDataPoints
      }
      
      onUpdate(updatedBlock)
    }
  }, [chartDataPoints, block.chartData, block, onUpdate])

  // Determine which data to render - prioritize saved data over calculated data
  // This ensures shared reports show the correct saved data
  // For owners: shows new period data when available, falls back to saved data
  // For invited users: always shows saved data
  const rowsToRender = React.useMemo(() => {
    const isOwner = permissions?.canEdit;
    const hasSavedData = block.chartData && block.chartData.length > 0;
    const hasFinancialData = !!contextFinancialData;
    
    // For owners: use new data if available, otherwise fall back to saved data
    // For invited users: always use saved data since they don't have financial data access
    if (isOwner && hasFinancialData && chartDataPoints.length > 0) {
      return chartDataPoints;
    } else if (hasSavedData) {
      return block.chartData;
    } else {
      return [];
    }
  }, [block.chartData, chartDataPoints, permissions, contextFinancialData]) || [];

  // Get enabled metrics from config
  const enabledMetrics = previewData.metrics.filter(m => m.enabled).map(m => m.id)
  const metricsConfig = previewData.metrics.reduce((acc, m) => {
    if (m.enabled) {
      acc[m.id] = { chartType: m.chartType, color: m.color }
    }
    return acc
  }, {} as Record<string, { chartType: 'line' | 'bar' | 'area'; color: string }>)

  // Determine if we have mixed chart types
  const chartTypes = enabledMetrics.map(metricId => 
    metricsConfig[metricId]?.chartType || 'line'
  )
  const hasMixedTypes = new Set(chartTypes).size > 1

  // Metric label mapping
  const metricLabels: Record<string, string> = {
    assetTurnover: 'Asset Turnover',
    returnOnEquity: 'Return on Equity (%)'
  }

  // Format values for display - use pre-formatted values like KPI dashboard
  const formatValue = (value: number, metricId: string, dataPoint?: any) => {
    // If we have the data point with formatted values, use those (like KPI dashboard)
    if (dataPoint) {
      if (metricId === 'returnOnEquity' && dataPoint.returnOnEquityFormatted) {
        return dataPoint.returnOnEquityFormatted
      }
      if (metricId === 'assetTurnover' && dataPoint.assetTurnoverFormatted) {
        return dataPoint.assetTurnoverFormatted
      }
    }
    
    // Fallback to custom formatting
    if (metricId === 'returnOnEquity') {
      return `${value.toFixed(2)}%`
    }
    return value.toFixed(2)
  }

  // Custom tooltip for the chart
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      // Find the data point for this label to access formatted values
      const dataPoint = rowsToRender.find(dp => dp.period === label)
      
      return (
        <div className="bg-background dark:bg-background p-3 border border-border rounded-lg shadow-lg">
          <p className="font-medium text-foreground mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center space-x-2 text-sm">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-muted-foreground">{entry.name}:</span>
              <span className="font-medium text-foreground">
                {formatValue(entry.value, entry.dataKey, dataPoint)}
              </span>
            </div>
          ))}
        </div>
      )
    }
    return null
  }


  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDelete(block.id)
  }

  const handleSaveEdit = () => {
    const enabledMetrics = previewData.metrics.filter(m => m.enabled)
    
    const updatedBlock: KPIEfficiencyChartBlock = {
      ...block,
      title: previewData.title,
      description: previewData.description,
      chartConfig: {
        showLegend: previewData.showLegend,
        showGrid: previewData.showGrid,
        metricsToShow: enabledMetrics.map(m => m.id),
        dateRange: {
          ...previewData.dateRange
        },
        metricsConfig: enabledMetrics.reduce((acc, m) => {
          acc[m.id] = { 
            chartType: m.chartType, 
            color: m.color 
          }
          return acc
        }, {} as Record<string, { chartType: 'line' | 'bar' | 'area'; color: string }>)
      }
    }
    
    onUpdate(updatedBlock)
    setEditSidebarOpen(false)
  }

  const handleCancelEdit = () => {
    setEditSidebarOpen(false)
  }

  const updatePreviewData = (field: string, value: any) => {
    setPreviewData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const updateMetric = (metricId: string, updates: Partial<MetricConfig>) => {
    setPreviewData(prev => ({
      ...prev,
      metrics: prev.metrics.map(metric =>
        metric.id === metricId ? { ...metric, ...updates } : metric
      )
    }))
  }

  const getPreviewChartConfig = () => {
    const enabledMetrics = previewData.metrics.filter(m => m.enabled)
    return {
      metricsToShow: enabledMetrics.map(m => m.id),
      metricsConfig: enabledMetrics.reduce((acc, m) => {
        acc[m.id] = { chartType: m.chartType, color: m.color }
        return acc
      }, {} as Record<string, { chartType: 'line' | 'bar' | 'area'; color: string }>),
      showLegend: previewData.showLegend,
      showGrid: previewData.showGrid,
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
        <div className="fixed top-0 right-0 h-full w-full md:w-80 lg:w-96 bg-background dark:bg-background shadow-2xl z-50 flex flex-col border-l border-border dark:border-border" onMouseDown={(e) => e.stopPropagation()}>
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-foreground">Chart Settings</h2>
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
              {/* Chart Title */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-foreground">Title</Label>
                <Input
                  value={previewData.title}
                  onChange={(e) => updatePreviewData('title', e.target.value)}
                  onMouseDown={(e) => e.stopPropagation()}
                  onDragStart={(e) => e.preventDefault()}
                  placeholder="Chart title"
                  className="h-9 text-sm border-border focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* Series */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium text-foreground">Series</Label>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-1 rounded">
                    {previewData.metrics.filter(m => m.enabled).length} of {previewData.metrics.length} selected
                  </span>
                </div>
                
                <div className="space-y-4">
                  {previewData.metrics.map((metric) => (
                    <div key={metric.id} className={`p-4 border rounded-lg transition-all ${
                      metric.enabled 
                        ? 'border-border bg-background dark:bg-background' 
                        : 'border-gray-100 bg-muted/50'
                    }`}>
                      {/* Metric Header */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center space-x-3">
                          <Popover>
                            <PopoverTrigger asChild>
                              <button
                                className="w-6 h-6 rounded border border-border hover:border-gray-400 transition-colors"
                                style={{ backgroundColor: metric.enabled ? metric.color : '#e5e7eb' }}
                                disabled={!metric.enabled}
                              />
                            </PopoverTrigger>
                            <PopoverContent className="w-40 p-3 bg-background dark:bg-background border border-border shadow-lg" side="right" align="start" sideOffset={10}>
                              <div className="grid grid-cols-4 gap-1.5">
                                {chartColors.map((color) => (
                                  <button
                                    key={color.value}
                                    onClick={(e) => {
                                      updateMetric(metric.id, { color: color.value });
                                      // Find the closest popover element and programmatically close it
                                      const popoverElement = (e.target as HTMLElement).closest('[data-radix-popover-content]');
                                      if (popoverElement) {
                                        // Add a small delay to ensure the color is updated first
                                        setTimeout(() => {
                                          document.body.click(); // This will close the popover
                                        }, 50);
                                      }
                                    }}
                                    className={`w-7 h-7 rounded border transition-all hover:scale-105 ${
                                      metric.color === color.value 
                                        ? 'border-gray-900 ring-2 ring-blue-500' 
                                        : 'border-border'
                                    }`}
                                    style={{ backgroundColor: color.color }}
                                    title={color.label}
                                  />
                                ))}
                              </div>
                            </PopoverContent>
                          </Popover>
                          <div>
                            <div className="text-sm font-medium text-foreground">
                              {metric.label}
                            </div>
                            <div className="text-xs text-muted-foreground">Efficiency metric</div>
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
                            className={`inline-block h-4 w-4 transform rounded-full bg-background dark:bg-background transition-transform ${
                              metric.enabled ? 'translate-x-6' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                      
                      {/* Chart Type Dropdown - Only show when enabled */}
                      {metric.enabled && (
                        <div className="space-y-3">
                          <div className="flex items-center space-x-3">
                            <Label className="text-xs text-muted-foreground uppercase tracking-wide w-16">Chart Type</Label>
                            <Select
                              value={metric.chartType}
                              onValueChange={(value) => updateMetric(metric.id, { chartType: value as 'line' | 'bar' | 'area' })}
                            >
                              <SelectTrigger className="h-8 w-28 text-sm border-border">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="bg-background dark:bg-background border border-border shadow-lg">
                                {chartTypeOptions.map((option) => {
                                  const IconComponent = option.icon
                                  return (
                                    <SelectItem key={option.value} value={option.value}>
                                      <div className="flex items-center space-x-2">
                                        <IconComponent className="w-3 h-3" />
                                        <span>{option.label}</span>
                                      </div>
                                    </SelectItem>
                                  )
                                })}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      )}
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
                      <SelectTrigger className="h-9 text-sm border-border bg-background dark:bg-background focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="Start month" />
                      </SelectTrigger>
                      <SelectContent className="bg-background dark:bg-background border border-border shadow-lg">
                        {availableMonths.map((month) => (
                          <SelectItem key={month.key} value={month.key}>
                            {month.label}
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
                      <SelectTrigger className="h-9 text-sm border-border bg-background dark:bg-background focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="End month" />
                      </SelectTrigger>
                      <SelectContent className="bg-background dark:bg-background border border-border shadow-lg">
                        {availableMonths.map((month) => (
                          <SelectItem key={month.key} value={month.key}>
                            {month.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <div className="h-px bg-secondary" />

              {/* Display Options */}
              <div className="space-y-4">
                <Label className="text-sm font-medium text-foreground">Display Options</Label>
                
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Legend</span>
                    <button
                      onClick={() => updatePreviewData('showLegend', !previewData.showLegend)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showLegend 
                          ? 'bg-green-50 dark:bg-green-900/200' 
                          : 'bg-gray-400'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-background dark:bg-background transition-transform ${
                          previewData.showLegend ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Grid lines</span>
                    <button
                      onClick={() => updatePreviewData('showGrid', !previewData.showGrid)}
                      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                        previewData.showGrid 
                          ? 'bg-green-50 dark:bg-green-900/200' 
                          : 'bg-gray-400'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-background dark:bg-background transition-transform ${
                          previewData.showGrid ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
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

  return (
    <>
      <div
        className={`group relative rounded-lg bg-card dark:bg-card transition-all duration-200 ${
          isSelected ? 'ring-2 ring-blue-500' : ''
        } ${isDragging ? 'opacity-50' : ''}`}
        onClick={onSelect}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        draggable
      >
        {/* Content */}
        <div>
          {/* Chart content - directly implemented instead of using KPIEfficiencyChartSection */}
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-xl font-semibold text-foreground">
                {canEdit ? (
                  <EditableContent
                    loggedIn={loggedIn}
                    canEdit={canEdit}
                    initialValue={previewData.title}
                    onSave={(value: string) => {
                      setPreviewData(prev => ({ ...prev, title: value }))
                      const updatedBlock = { ...block, title: value }
                      onUpdate(updatedBlock)
                    }}
                    className="text-xl font-semibold text-foreground"
                    isTitle={true}
                    richText={false}
                  />
                ) : (
                  previewData.title
                )}
              </div>
              {previewData.description && (
                <div className="text-sm text-muted-foreground">
                  {canEdit ? (
                    <EditableContent
                      canEdit={canEdit}
                      loggedIn={loggedIn}
                      initialValue={previewData.description}
                      onSave={(value: string) => {
                        setPreviewData(prev => ({ ...prev, description: value }))
                        const updatedBlock = { ...block, description: value }
                        onUpdate(updatedBlock)
                      }}
                      className="text-sm text-muted-foreground"
                      isTitle={false}
                      richText={false}
                    />
                  ) : (
                    previewData.description
                  )}
                </div>
              )}
            </div>
            
            {/* Chart */}
            <div className="h-96">
              {rowsToRender.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mb-2 text-muted-foreground" />
                  <p>No efficiency data available for the selected period</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {hasMixedTypes ? (
                    <ComposedChart data={rowsToRender} margin={{ top: 8, right: 12, bottom: 8, left: 12 }}>
                      {previewData.showGrid && <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.4} />}
                      <XAxis dataKey="period" tick={{ fontSize: 10 }} tickMargin={6} interval="preserveStartEnd" />
                      <YAxis tick={{ fontSize: 10 }} tickMargin={8} tickCount={5} />
                      <Tooltip content={<CustomTooltip />} />
                      {previewData.showLegend && <Legend />}
                      {enabledMetrics.map((metricId) => {
                        const config = metricsConfig[metricId] || { chartType: 'line', color: '#3b82f6' }
                        
                        if (config.chartType === 'bar') {
                          return (
                            <Bar
                              key={metricId}
                              dataKey={metricId}
                              fill={config.color}
                              name={metricLabels[metricId] || metricId}
                            />
                          )
                        } else if (config.chartType === 'area') {
                          return (
                            <Area
                              key={metricId}
                              type="monotone"
                              dataKey={metricId}
                              stroke={config.color}
                              fill={config.color}
                              fillOpacity={0.3}
                              name={metricLabels[metricId] || metricId}
                              strokeWidth={2}
                            />
                          )
                        } else {
                          return (
                            <Line
                              key={metricId}
                              type="monotone"
                              dataKey={metricId}
                              stroke={config.color}
                              name={metricLabels[metricId] || metricId}
                              strokeWidth={2}
                            />
                          )
                        }
                      })}
                    </ComposedChart>
                  ) : (
                    (() => {
                      const chartType = enabledMetrics.length > 0 ? 
                        (metricsConfig[enabledMetrics[0]]?.chartType || 'line') : 'line'

                      if (chartType === 'bar') {
                        return (
                          <BarChart data={rowsToRender} margin={{ top: 8, right: 12, bottom: 8, left: 12 }}>
                            {previewData.showGrid && <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.4} />}
                            <XAxis dataKey="period" tick={{ fontSize: 10 }} tickMargin={6} interval="preserveStartEnd" />
                            <YAxis tick={{ fontSize: 10 }} tickMargin={8} tickCount={5} />
                            <Tooltip content={<CustomTooltip />} />
                            {previewData.showLegend && <Legend />}
                            {enabledMetrics.map((metricId) => {
                              const config = metricsConfig[metricId] || { chartType: 'bar', color: '#3b82f6' }
                              return (
                                <Bar
                                  key={metricId}
                                  dataKey={metricId}
                                  fill={config.color}
                                  name={metricLabels[metricId] || metricId}
                                />
                              )
                            })}
                          </BarChart>
                        )
                      } else if (chartType === 'area') {
                        return (
                          <AreaChart data={rowsToRender} margin={{ top: 8, right: 12, bottom: 8, left: 12 }}>
                            {previewData.showGrid && <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.4} />}
                            <XAxis dataKey="period" tick={{ fontSize: 10 }} tickMargin={6} interval="preserveStartEnd" />
                            <YAxis tick={{ fontSize: 10 }} tickMargin={8} tickCount={5} />
                            <Tooltip content={<CustomTooltip />} />
                            {previewData.showLegend && <Legend />}
                            {enabledMetrics.map((metricId) => {
                              const config = metricsConfig[metricId] || { chartType: 'area', color: '#3b82f6' }
                              return (
                                <Area
                                  key={metricId}
                                  type="monotone"
                                  dataKey={metricId}
                                  stroke={config.color}
                                  fill={config.color}
                                  fillOpacity={0.3}
                                  name={metricLabels[metricId] || metricId}
                                  strokeWidth={2}
                                />
                              )
                            })}
                          </AreaChart>
                        )
                      } else {
                        return (
                          <LineChart data={rowsToRender} margin={{ top: 8, right: 12, bottom: 8, left: 12 }}>
                            {previewData.showGrid && <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.4} />}
                            <XAxis dataKey="period" tick={{ fontSize: 10 }} tickMargin={6} interval="preserveStartEnd" />
                            <YAxis tick={{ fontSize: 10 }} tickMargin={8} tickCount={5} />
                            <Tooltip content={<CustomTooltip />} />
                            {previewData.showLegend && <Legend />}
                            {enabledMetrics.map((metricId) => {
                              const config = metricsConfig[metricId] || { chartType: 'line', color: '#3b82f6' }
                              return (
                                <Line
                                  key={metricId}
                                  type="monotone"
                                  dataKey={metricId}
                                  stroke={config.color}
                                  name={metricLabels[metricId] || metricId}
                                  strokeWidth={2}
                                  dot={{ r: 3 }}
                                />
                              )
                            })}
                          </LineChart>
                        )
                      }
                    })()
                  )}
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Render sidebar using portal */}
      {renderSidebar()}
    </>
  )
}
