import React, { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { KPIProfitabilityBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Trash2, GripVertical, Edit, X, Calendar, TrendingUp, BarChart3, AreaChart } from 'lucide-react'
import KPIProfitabilitySection from '@/app/finance-report/components/sections/KPIProfitabilitySection'
import { type SelectedPeriod } from '../../utils/financialDataService'
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { format } from "date-fns"
import { useFinanceData } from '../../contexts/FinanceDataContext'

interface KPIProfitabilityBlockComponentProps {
  block: KPIProfitabilityBlock
  onUpdate: (block: KPIProfitabilityBlock) => void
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

// Enhanced metrics with individual settings for profitability
interface MetricConfig {
  id: string
  label: string
  enabled: boolean
  chartType: 'line' | 'bar' | 'area'
  color: string
}

// Available chart colors - Green/Blue theme for KPI Profitability
const chartColors = [
  { value: '#22c55e', label: 'Green 500', color: '#22c55e' },
  { value: '#16a34a', label: 'Green 600', color: '#16a34a' },
  { value: '#15803d', label: 'Green 700', color: '#15803d' },
  { value: '#166534', label: 'Green 800', color: '#166534' },
  { value: '#4ade80', label: 'Green 400', color: '#4ade80' },
  { value: '#86efac', label: 'Green 300', color: '#86efac' },
  { value: '#3b82f6', label: 'Blue 500', color: '#3b82f6' },
  { value: '#2563eb', label: 'Blue 600', color: '#2563eb' },
  { value: '#1d4ed8', label: 'Blue 700', color: '#1d4ed8' },
  { value: '#1e40af', label: 'Blue 800', color: '#1e40af' },
  { value: '#10b981', label: 'Emerald 500', color: '#10b981' },
  { value: '#059669', label: 'Emerald 600', color: '#059669' },
]

// Chart type options with icons
const chartTypeOptions = [
  { value: 'line', label: 'Line', icon: TrendingUp },
  { value: 'bar', label: 'Bar', icon: BarChart3 },
  { value: 'area', label: 'Area', icon: AreaChart },
]

export default function KPIProfitabilityBlockComponent({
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
}: KPIProfitabilityBlockComponentProps) {
  const [localEditSidebarOpen, setLocalEditSidebarOpen] = useState(false)
  
  // Get financial data context at the top level
  const { financialData: contextFinancialData } = useFinanceData()
  
  // Initialize with default values - all profitability metrics enabled with green/blue colors and line charts
  const getDefaultMetrics = () => [
    {
      id: 'revenue',
      label: 'Revenue',
      enabled: block.chartConfig?.metricsToShow?.includes('revenue') !== false,
      chartType: (block.chartConfig?.metricsConfig?.revenue?.chartType || 'line') as 'line' | 'bar' | 'area',
      color: block.chartConfig?.metricsConfig?.revenue?.color || '#22c55e'
    },
    {
      id: 'grossProfit',
      label: 'Gross Profit',
      enabled: block.chartConfig?.metricsToShow?.includes('grossProfit') !== false,
      chartType: (block.chartConfig?.metricsConfig?.grossProfit?.chartType || 'line') as 'line' | 'bar' | 'area',
      color: block.chartConfig?.metricsConfig?.grossProfit?.color || '#16a34a'
    },
    {
      id: 'operatingProfit',
      label: 'Operating Profit',
      enabled: block.chartConfig?.metricsToShow?.includes('operatingProfit') !== false,
      chartType: (block.chartConfig?.metricsConfig?.operatingProfit?.chartType || 'line') as 'line' | 'bar' | 'area',
      color: block.chartConfig?.metricsConfig?.operatingProfit?.color || '#3b82f6'
    },
    {
      id: 'grossProfitMargin',
      label: 'Gross Profit Margin (%)',
      enabled: block.chartConfig?.metricsToShow?.includes('grossProfitMargin') !== false,
      chartType: (block.chartConfig?.metricsConfig?.grossProfitMargin?.chartType || 'line') as 'line' | 'bar' | 'area',
      color: block.chartConfig?.metricsConfig?.grossProfitMargin?.color || '#10b981'
    },
    {
      id: 'operatingProfitMargin',
      label: 'Operating Profit Margin (%)',
      enabled: block.chartConfig?.metricsToShow?.includes('operatingProfitMargin') !== false,
      chartType: (block.chartConfig?.metricsConfig?.operatingProfitMargin?.chartType || 'line') as 'line' | 'bar' | 'area',
      color: block.chartConfig?.metricsConfig?.operatingProfitMargin?.color || '#059669'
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
      title: block.title || 'KPI Profitability Analysis',
      description: block.description || 'Profitability metrics and trends over time',
      showLegend: block.chartConfig?.showLegend !== false,
      showGrid: block.chartConfig?.showGrid !== false,
      showSummary: block.chartConfig?.showSummary !== false,
      dateRange: {
        startMonth: block.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ''),
        endMonth: block.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : '')
      },
      frequency: 'month',
      metrics: getDefaultMetrics()
    }
  })

  // Use external sidebar state if provided, otherwise use local state
  const editSidebarOpen = onEditSidebarChange ? isEditSidebarOpen : localEditSidebarOpen
  const setEditSidebarOpen = onEditSidebarChange ? onEditSidebarChange : setLocalEditSidebarOpen

  // Update preview data when block changes or when contextFinancialData changes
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
      title: block.title || 'KPI Profitability Analysis',
      description: block.description || 'Profitability metrics and trends over time',
      showLegend: block.chartConfig?.showLegend !== false,
      showGrid: block.chartConfig?.showGrid !== false,
      showSummary: block.chartConfig?.showSummary !== false,
      dateRange: {
        startMonth: block.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ''),
        endMonth: block.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : '')
      },
      frequency: 'month',
      metrics: getDefaultMetrics()
    })
  }, [block, contextFinancialData])

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation()
    setEditSidebarOpen(true)
  }

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation()
    onDelete(block.id)
  }

  const handleSaveEdit = () => {
    // Create metrics config from current state
    const metricsConfig: Record<string, { chartType: 'line' | 'bar' | 'area'; color: string }> = {}
    const metricsToShow: string[] = []
    
    previewData.metrics.forEach(metric => {
      if (metric.enabled) {
        metricsToShow.push(metric.id)
      }
      metricsConfig[metric.id] = {
        chartType: metric.chartType,
        color: metric.color
      }
    })
    
    const updatedBlock: KPIProfitabilityBlock = {
      ...block,
      title: previewData.title,
      description: previewData.description,
      chartConfig: {
        ...block.chartConfig,
        showLegend: previewData.showLegend,
        showGrid: previewData.showGrid,
        showSummary: previewData.showSummary,
        dateRange: {
          startMonth: previewData.dateRange.startMonth,
          endMonth: previewData.dateRange.endMonth,
        },
        metricsToShow,
        metricsConfig
      }
    }
    
    onUpdate(updatedBlock)
    setEditSidebarOpen(false)
  }

  const handleCancelEdit = () => {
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
    
    // Reset to block's saved state
    setPreviewData({
      title: block.title || 'KPI Profitability Analysis',
      description: block.description || 'Profitability metrics and trends over time',
      showLegend: block.chartConfig?.showLegend !== false,
      showGrid: block.chartConfig?.showGrid !== false,
      showSummary: block.chartConfig?.showSummary !== false,
      dateRange: {
        startMonth: block.chartConfig?.dateRange?.startMonth || (availableMonths.length > 0 ? availableMonths[0] : ''),
        endMonth: block.chartConfig?.dateRange?.endMonth || (availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : '')
      },
      frequency: 'month',
      metrics: getDefaultMetrics()
    })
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

  const getAvailableMonths = () => {
    if (!contextFinancialData) return []
    
    // Get chronologically sorted months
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
      showSummary: previewData.showSummary,
      dateRange: previewData.dateRange
    }
  }

  const ColorPicker = ({ color, onChange }: { color: string; onChange: (color: string) => void }) => {
    const [isOpen, setIsOpen] = useState(false)
    
    return (
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className="w-8 h-8 p-0 border-2"
            style={{ backgroundColor: color }}
            onClick={() => setIsOpen(!isOpen)}
          >
            <span className="sr-only">Pick color</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-64 p-3">
          <div className="grid grid-cols-4 gap-2">
            {chartColors.map((colorOption) => (
              <button
                key={colorOption.value}
                className="w-12 h-8 rounded border-2 hover:border-gray-400 transition-colors"
                style={{ backgroundColor: colorOption.color }}
                onClick={() => {
                  onChange(colorOption.value)
                  setIsOpen(false)
                }}
                title={colorOption.label}
              />
            ))}
          </div>
        </PopoverContent>
      </Popover>
    )
  }

  const renderSidebar = () => {
    if (!editSidebarOpen) return null

    const sidebarContent = (
      <>
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={handleCancelEdit}
        />
        
        {/* Sidebar */}
        <div className="fixed top-0 right-0 w-96 h-full bg-card shadow-xl z-50 overflow-y-auto">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border bg-muted">
            <h2 className="text-lg font-semibold text-foreground">Chart Settings</h2>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCancelEdit}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="p-4 space-y-6">
            {/* Basic Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={previewData.title}
                    onChange={(e) => updatePreviewData('title', e.target.value)}
                    placeholder="Chart title"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={previewData.description}
                    onChange={(e) => updatePreviewData('description', e.target.value)}
                    placeholder="Chart description"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Series Configuration */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Series Configuration</CardTitle>
                <CardDescription>Configure which profitability metrics to display</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {previewData.metrics.map((metric) => (
                  <div key={metric.id} className="space-y-3 p-3 border border-border rounded-lg">
                    {/* Metric toggle and label */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <Switch
                          checked={metric.enabled}
                          onCheckedChange={(checked) => updateMetric(metric.id, { enabled: checked })}
                        />
                        <span className="text-sm font-medium">{metric.label}</span>
                      </div>
                      <ColorPicker
                        color={metric.color}
                        onChange={(color) => updateMetric(metric.id, { color })}
                      />
                    </div>
                    
                    {/* Chart type selector */}
                    {metric.enabled && (
                      <div>
                        <Label className="text-xs text-muted-foreground">Chart Type</Label>
                        <Select
                          value={metric.chartType}
                          onValueChange={(value: 'line' | 'bar' | 'area') => updateMetric(metric.id, { chartType: value })}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {chartTypeOptions.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                <div className="flex items-center space-x-2">
                                  <option.icon className="h-4 w-4" />
                                  <span>{option.label}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Date Range */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Date Range</CardTitle>
                <CardDescription>Select the period to analyze</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="startMonth">Start Month</Label>
                    <Select
                      value={previewData.dateRange.startMonth}
                      onValueChange={(value) => updatePreviewData('dateRange', { ...previewData.dateRange, startMonth: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select start month" />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        <div className="p-2 sticky top-0 bg-background dark:bg-background border-b border-border dark:border-border">
                          <input
                            type="text"
                            placeholder="Search months..."
                            className="w-full px-2 py-1 text-sm border border-border dark:border-border rounded bg-background dark:bg-background"
                            onChange={(e) => {
                              // Simple search functionality can be added here
                            }}
                          />
                        </div>
                        {getAvailableMonths().map((month) => (
                          <SelectItem key={month.key} value={month.key}>
                            {month.display}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="endMonth">End Month</Label>
                    <Select
                      value={previewData.dateRange.endMonth}
                      onValueChange={(value) => updatePreviewData('dateRange', { ...previewData.dateRange, endMonth: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select end month" />
                      </SelectTrigger>
                      <SelectContent className="max-h-64">
                        <div className="p-2 sticky top-0 bg-background dark:bg-background border-b border-border dark:border-border">
                          <input
                            type="text"
                            placeholder="Search months..."
                            className="w-full px-2 py-1 text-sm border border-border dark:border-border rounded bg-background dark:bg-background"
                            onChange={(e) => {
                              // Simple search functionality can be added here
                            }}
                          />
                        </div>
                        {getAvailableMonths().map((month) => (
                          <SelectItem key={month.key} value={month.key}>
                            {month.display}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="text-xs text-muted-foreground bg-muted p-3 rounded">
                  <Calendar className="h-4 w-4 inline mr-1" />
                  Data available for {getAvailableMonths().length} months
                </div>
                
                {/* Quick Actions */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const months = getAvailableMonths()
                      if (months.length > 0) {
                        updatePreviewData('dateRange', {
                          startMonth: months[0].key,
                          endMonth: months[months.length - 1].key
                        })
                      }
                    }}
                  >
                    All Data
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const months = getAvailableMonths()
                      if (months.length >= 12) {
                        updatePreviewData('dateRange', {
                          startMonth: months[months.length - 12].key,
                          endMonth: months[months.length - 1].key
                        })
                      }
                    }}
                  >
                    Last 12 Months
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Display Options */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Display Options</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="showLegend">Show Legend</Label>
                  <Switch
                    id="showLegend"
                    checked={previewData.showLegend}
                    onCheckedChange={(checked) => updatePreviewData('showLegend', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="showGrid">Show Grid Lines</Label>
                  <Switch
                    id="showGrid"
                    checked={previewData.showGrid}
                    onCheckedChange={(checked) => updatePreviewData('showGrid', checked)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="showSummary">Show Summary Cards</Label>
                  <Switch
                    id="showSummary"
                    checked={previewData.showSummary}
                    onCheckedChange={(checked) => updatePreviewData('showSummary', checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-background dark:bg-background border-t border-border dark:border-border p-4 flex justify-end space-x-2">
            <Button variant="outline" onClick={handleCancelEdit}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit}>
              Save Changes
            </Button>
          </div>
        </div>
      </>
    )

    return createPortal(sidebarContent, document.body)
  }

  return (
    <>
      <div
        className={`group relative rounded-lg border bg-card dark:bg-card transition-all duration-200 ${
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
            <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg">
              <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="font-medium text-foreground">KPI Profitability</h3>
              <p className="text-sm text-muted-foreground">Profitability metrics and trends</p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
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
        </div>

        {/* Content */}
        <div className="p-6">
          <KPIProfitabilitySection
            title={previewData.title}
            description={previewData.description}
            reportData={reportData}
            onContentChange={onContentChange}
            financialData={financialData}
            chartData={[]}
            selectedPeriod={selectedPeriod}
            chartConfig={getPreviewChartConfig()}
          />
        </div>
      </div>

      {/* Edit Sidebar */}
      {renderSidebar()}
    </>
  )
} 