import React, { useState } from 'react'
import { ChevronDown, ChevronUp, Users, GripVertical, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { IndividualMetricBlock, MetricCategory } from '../../types/blocks'
import IndividualMetricBlockComponent from './IndividualMetricBlockComponent'

interface SimpleMetricGroupProps {
  title: string
  category: MetricCategory
  metrics: IndividualMetricBlock[]
  onUpdateMetric: (metric: IndividualMetricBlock) => void
  onDeleteMetric: (metricId: string) => void
  onDeleteGroup: () => void
  onUngroupMetric: (metricId: string) => void
  financialData?: any
  selectedPeriod?: any
}

const categoryConfig = {
  profitability: {
    label: 'Profitability',
    color: 'bg-green-100 text-green-800 dark:text-green-300',
    bgColor: 'bg-green-50 dark:bg-green-900/20',
    icon: '💰'
  },
  efficiency: {
    label: 'Efficiency', 
    color: 'bg-blue-100 text-blue-800 dark:text-blue-300',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    icon: '⚡'
  },
  liquidity: {
    label: 'Liquidity',
    color: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-300', 
    bgColor: 'bg-purple-50 dark:bg-purple-900/20',
    icon: '💧'
  },
  growth: {
    label: 'Growth',
    color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-300',
    bgColor: 'bg-orange-50 dark:bg-orange-900/20', 
    icon: '📈'
  }
}

export default function SimpleMetricGroup({
  title,
  category,
  metrics,
  onUpdateMetric,
  onDeleteMetric,
  onDeleteGroup,
  onUngroupMetric,
  financialData,
  selectedPeriod
}: SimpleMetricGroupProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const categoryInfo = categoryConfig[category]

  return (
    <Card className={cn("w-full border-2", categoryInfo.bgColor)}>
      {/* Group Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
            <span className="text-lg">{categoryInfo.icon}</span>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-foreground">{title}</h3>
              <Badge className={cn("text-xs", categoryInfo.color)}>
                {categoryInfo.label}
              </Badge>
            </div>
          </div>
          
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground mr-2">{metrics.length} metrics</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="h-8 w-8 p-0"
            >
              {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onDeleteGroup}
              className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Metrics Grid */}
      {!isCollapsed && (
        <div className="p-4">
          {metrics.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-8 w-8 mx-auto mb-2" />
              <p className="text-sm">No metrics grouped</p>
              <p className="text-xs mt-1">Drag individual metrics here to group them</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {metrics.map((metric) => (
                <div key={metric.id} className="relative group">
                  {/* Ungroup button */}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onUngroupMetric(metric.id)}
                    className="absolute -top-2 -right-2 h-6 w-6 p-0 bg-card shadow-sm border opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                  
                  <IndividualMetricBlockComponent
                    permissions={null}
                    block={metric}
                    onUpdate={onUpdateMetric}
                    onDelete={onDeleteMetric}
                    isSelected={false}
                    onSelect={() => {}}
                    onDragStart={() => {}}
                    onDragOver={() => {}}
                    onDrop={() => {}}
                    isDragging={false}
                    financialData={financialData}
                    selectedPeriod={selectedPeriod}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  )
} 