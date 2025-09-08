import React, { useState } from 'react'
import { GraphBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Trash2, GripVertical, Plus, Minus, BarChart3 } from 'lucide-react'
import { BarChart, Bar, LineChart, Line, PieChart, Pie, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts'

interface GraphBlockComponentProps {
  block: GraphBlock
  onUpdate: (block: GraphBlock) => void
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
}

const chartColors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#84CC16', '#F97316']

export default function GraphBlockComponent({
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDrop,
  isDragging = false,
  isDropTarget = false,
  isInColumn = false
}: GraphBlockComponentProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState(block.title || 'Chart')
  const [chartType, setChartType] = useState(block.chartType || 'bar')
  const [xAxisLabel, setXAxisLabel] = useState(block.xAxisLabel || 'X Axis')
  const [yAxisLabel, setYAxisLabel] = useState(block.yAxisLabel || 'Y Axis')
  const [data, setData] = useState(block.data || [
    { label: 'Sample 1', value: 100 },
    { label: 'Sample 2', value: 150 },
    { label: 'Sample 3', value: 120 },
    { label: 'Sample 4', value: 180 }
  ])

  const handleSave = () => {
    onUpdate({
      ...block,
      title,
      chartType,
      xAxisLabel,
      yAxisLabel,
      data
    })
    setIsEditing(false)
  }

  const handleCancel = () => {
    setTitle(block.title || 'Chart')
    setChartType(block.chartType || 'bar')
    setXAxisLabel(block.xAxisLabel || 'X Axis')
    setYAxisLabel(block.yAxisLabel || 'Y Axis')
    setData(block.data || [
      { label: 'Sample 1', value: 100 },
      { label: 'Sample 2', value: 150 },
      { label: 'Sample 3', value: 120 },
      { label: 'Sample 4', value: 180 }
    ])
    setIsEditing(false)
  }

  const addDataPoint = () => {
    const currentData = data || [];
    setData([...currentData, { label: '', value: 0 }])
  }

  const removeDataPoint = (index: number) => {
    setData((data || []).filter((_, i) => i !== index))
  }

  const updateDataPoint = (index: number, field: 'label' | 'value', value: string | number) => {
    const currentData = data || [];
    const newData = [...currentData]
    newData[index] = { ...newData[index], [field]: value }
    setData(newData)
  }

  const renderChart = () => {
    if (!data || data.length === 0) {
      return (
        <div className="h-64 flex items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded">
          No data to display. Add data points to see the chart.
        </div>
      )
    }

    const chartHeight = isInColumn ? 200 : 300

    switch (block.chartType) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill={chartColors[0]} />
            </BarChart>
          </ResponsiveContainer>
        )
      case 'line':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="value" stroke={chartColors[0]} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        )
      case 'area':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="label" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area type="monotone" dataKey="value" stroke={chartColors[0]} fill={chartColors[0]} fillOpacity={0.6} />
            </AreaChart>
          </ResponsiveContainer>
        )
      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={chartHeight}>
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                cx="50%"
                cy="50%"
                outerRadius={isInColumn ? 60 : 80}
                fill={chartColors[0]}
                label
              >
                {(data || []).map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={chartColors[index % chartColors.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        )
      default:
        return null
    }
  }

  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected 
          ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' 
          : isDropTarget
          ? 'border-green-400 bg-green-50 dark:bg-green-900/20 border-dashed'
          : 'border-transparent hover:border-border hover:bg-muted'
      } ${isDragging ? 'opacity-50 transform scale-95' : ''}`}
      onClick={onSelect}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <div className="flex items-start gap-3">
        <div 
          className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
        
        <div className="flex-1">
          {isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Chart Title</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter chart title..."
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">Chart Type</label>
                  <Select value={chartType} onValueChange={(value: 'line' | 'bar' | 'pie' | 'area') => setChartType(value)}>
                    <SelectTrigger className="bg-card">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-border shadow-lg z-50">
                      <SelectItem value="bar" className="bg-white hover:bg-secondary">Bar Chart</SelectItem>
                      <SelectItem value="line" className="bg-white hover:bg-secondary">Line Chart</SelectItem>
                      <SelectItem value="area" className="bg-white hover:bg-secondary">Area Chart</SelectItem>
                      <SelectItem value="pie" className="bg-white hover:bg-secondary">Pie Chart</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">X-Axis Label</label>
                  <Input
                    value={xAxisLabel}
                    onChange={(e) => setXAxisLabel(e.target.value)}
                    placeholder="X-axis label..."
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">Y-Axis Label</label>
                  <Input
                    value={yAxisLabel}
                    onChange={(e) => setYAxisLabel(e.target.value)}
                    placeholder="Y-axis label..."
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium">Data Points</label>
                  <Button size="sm" onClick={addDataPoint} variant="outline">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Point
                  </Button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {(data || []).map((point, index) => (
                    <div key={index} className="flex gap-2 items-center">
                      <Input
                        placeholder="Label"
                        value={point.label}
                        onChange={(e) => updateDataPoint(index, 'label', e.target.value)}
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        placeholder="Value"
                        value={point.value}
                        onChange={(e) => updateDataPoint(index, 'value', parseFloat(e.target.value) || 0)}
                        className="flex-1"
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => removeDataPoint(index)}
                        disabled={(data || []).length <= 1}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSave}>
                  Save
                </Button>
                <Button size="sm" variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div 
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation()
                setIsEditing(true)
              }}
            >
              <h3 className={`font-semibold mb-4 ${isInColumn ? 'text-lg' : 'text-xl'}`}>
                {block.title || 'Untitled Chart'}
              </h3>
              {renderChart()}
              {(block.xAxisLabel || block.yAxisLabel) && (
                <div className="mt-2 text-sm text-muted-foreground flex justify-between">
                  <span>{block.xAxisLabel}</span>
                  <span>{block.yAxisLabel}</span>
                </div>
              )}
            </div>
          )}
        </div>
        
        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(block.id)
            }}
            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
} 