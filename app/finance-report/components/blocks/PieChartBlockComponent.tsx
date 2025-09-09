import React, { useState } from 'react'
import { PieChartBlock } from '../../types/blocks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Trash2, GripVertical, Plus, Minus, PieChart as PieChartIcon } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, Sector } from 'recharts'
import { useTheme } from 'next-themes'

interface PieChartBlockComponentProps {
  block: PieChartBlock
  onUpdate: (block: PieChartBlock) => void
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

// Theme-aware chart colors
const getChartColors = (isDark: boolean) => {
  return isDark ? [
    '#60A5FA', '#34D399', '#FBBF24', '#F87171', 
    '#A78BFA', '#22D3EE', '#A3E635', '#FB923C',
    '#F472B6', '#818CF8', '#2DD4BF', '#FB7185'
  ] : [
    '#3B82F6', '#10B981', '#F59E0B', '#EF4444', 
    '#8B5CF6', '#06B6D4', '#84CC16', '#F97316',
    '#EC4899', '#6366F1', '#14B8A6', '#F43F5E'
  ];
};

export default function PieChartBlockComponent({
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
}: PieChartBlockComponentProps) {
  const { theme } = useTheme()
  const [isEditing, setIsEditing] = useState(false)
  const [title, setTitle] = useState(block.title || 'Pie Chart')
  const [showLegend, setShowLegend] = useState(block.showLegend ?? true)
  const [donut, setDonut] = useState(block.donut ?? false)
  
  // Get theme-aware colors
  const chartColors = getChartColors(theme === 'dark')
  const [data, setData] = useState(block.data || [
    { label: 'Sample A', value: 30, color: chartColors[0] },
    { label: 'Sample B', value: 25, color: chartColors[1] },
    { label: 'Sample C', value: 20, color: chartColors[2] },
    { label: 'Sample D', value: 25, color: chartColors[3] }
  ])
  const [activeIndex, setActiveIndex] = useState(-1);

  // Save changes
  const handleSave = () => {
    onUpdate({
      ...block,
      title,
      showLegend,
      donut,
      data
    })
    setIsEditing(false)
  }

  // Cancel editing
  const handleCancel = () => {
    setTitle(block.title || 'Pie Chart')
    setShowLegend(block.showLegend ?? true)
    setDonut(block.donut ?? false)
    setData(block.data || [
      { label: 'Sample A', value: 30, color: chartColors[0] },
      { label: 'Sample B', value: 25, color: chartColors[1] },
      { label: 'Sample C', value: 20, color: chartColors[2] },
      { label: 'Sample D', value: 25, color: chartColors[3] }
    ])
    setIsEditing(false)
  }

  // Add a new data point
  const addDataPoint = () => {
    const currentData = data || [];
    const newData = [...currentData, { 
      label: `Item ${currentData.length + 1}`, 
      value: 10, 
      color: chartColors[currentData.length % chartColors.length]
    }];
    setData(newData);
    
    // Scroll to the newly added slice after a short delay to ensure DOM update
    setTimeout(() => {
      const dataPointElements = document.querySelectorAll('.pie-data-point');
      if (dataPointElements.length > 0) {
        const lastElement = dataPointElements[dataPointElements.length - 1];
        lastElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }, 100);
  }

  // Remove a data point
  const removeDataPoint = (index: number) => {
    setData((data || []).filter((_, i) => i !== index))
  }

  // Update a data point
  const updateDataPoint = (index: number, field: 'label' | 'value' | 'color', value: string | number) => {
    const currentData = data || [];
    const newData = [...currentData]
    newData[index] = { ...newData[index], [field]: value }
    setData(newData)
  }

  // For custom active sector in the pie chart
  const onPieEnter = (_: any, index: number) => {
    setActiveIndex(index);
  };

  // Render active shape with additional info for hover
  const renderActiveShape = (props: any) => {
    const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, fill } = props;
    
    return (
      <g>
        <Sector
          cx={cx}
          cy={cy}
          innerRadius={innerRadius}
          outerRadius={outerRadius + 5}
          startAngle={startAngle}
          endAngle={endAngle}
          fill={fill}
        />
      </g>
    );
  };

  // Render the pie chart
  const renderChart = () => {
    if (!data || data.length === 0) {
      return (
        <div className="h-64 flex items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded bg-muted/20">
          No data to display. Add data points to see the chart.
        </div>
      )
    }

    const chartHeight = isInColumn ? 250 : 350;
    const innerRadius = donut ? (isInColumn ? 40 : 60) : 0;
    const outerRadius = isInColumn ? 80 : 100;
    
    return (
      <ResponsiveContainer width="100%" height={chartHeight}>
        <PieChart>
          <Pie
            activeIndex={activeIndex}
            activeShape={renderActiveShape}
            data={data}
            dataKey="value"
            nameKey="label"
            cx="50%"
            cy="50%"
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            onMouseEnter={onPieEnter}
            label={!isInColumn && data.length < 8}
          >
            {data.map((entry, index) => (
              <Cell 
                key={`cell-${index}`} 
                fill={entry.color || chartColors[index % chartColors.length]} 
              />
            ))}
          </Pie>
          {showLegend && <Legend />}
          <Tooltip formatter={(value) => [`${value}`, 'Value']} />
        </PieChart>
      </ResponsiveContainer>
    );
  };

  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected 
          ? 'border-primary bg-primary/10' 
          : isDropTarget
          ? 'border-green-400 bg-green-50 dark:bg-green-900/20 border-dashed'
          : 'border-transparent '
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
        <div className="flex-1">
          {isEditing ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2 text-foreground">Chart Title</label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter chart title..."
                />
              </div>

              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="show-legend" 
                    checked={showLegend} 
                    onCheckedChange={(checked) => setShowLegend(checked === true)} 
                  />
                  <label htmlFor="show-legend" className="text-sm font-medium text-foreground">
                    Show Legend
                  </label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="donut-chart" 
                    checked={donut} 
                    onCheckedChange={(checked) => setDonut(checked === true)} 
                  />
                  <label htmlFor="donut-chart" className="text-sm font-medium text-foreground">
                    Donut Chart
                  </label>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-2">
                  <label className="block text-sm font-medium text-foreground">Data Points</label>
                  <Button size="sm" onClick={addDataPoint} variant="outline">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Slice
                  </Button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {(data || []).map((point, index) => (
                    <div key={index} className="flex gap-2 items-center pie-data-point">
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
                        className="w-24"
                      />
                      <div 
                        className="w-6 h-6 rounded-full cursor-pointer" 
                        style={{ backgroundColor: point.color || chartColors[index % chartColors.length] }}
                        onClick={() => {
                          // Simple color picker - cycle through colors
                          const currentColorIndex = chartColors.indexOf(point.color || chartColors[index % chartColors.length]);
                          const nextColorIndex = (currentColorIndex + 1) % chartColors.length;
                          updateDataPoint(index, 'color', chartColors[nextColorIndex]);
                        }}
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
              <h3 className={`font-semibold mb-4 text-foreground ${isInColumn ? 'text-lg' : 'text-xl'}`}>
                {block.title || 'Pie Chart'}
              </h3>
              {renderChart()}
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
            className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
        </div>
      </div>
    </div>
  )
}
