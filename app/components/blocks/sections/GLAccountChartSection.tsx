import React from 'react'
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart
} from 'recharts'
import { formatCurrency } from '@/lib/utils'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import EditableContent from '../EditableContent'

interface GLAccountChartSectionProps {
  data: any[]
  groups: {
    id: string
    chartType: 'line' | 'bar' | 'area'
    color: string
    label?: string
  }[]
  showLegend?: boolean
  showGrid?: boolean
  height?: number
  title?: string
  description?: string
  canEdit?: boolean
  loggedIn?: boolean
  onContentChange?: (field: string, value: string) => void
}

export default function GLAccountChartSection({
  data,
  groups,
  showLegend = true,
  showGrid = true,
  height = 400,
  title = 'GL Account Analysis',
  description,
  canEdit,
  loggedIn,
  onContentChange
}: GLAccountChartSectionProps) {
  // Format the period label for display
  const formatPeriod = (period: string) => {
    const [month, year] = period.split('-')
    return `${month.charAt(0).toUpperCase() + month.slice(1).slice(0, 3)} ${year}`
  }

  // Format the value for tooltip
  const formatValue = (value: number) => {
    return formatCurrency(value)
  }

  // Custom tooltip component
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-popover p-4 rounded-lg">
          <p className="font-medium text-foreground mb-2">{formatPeriod(label)}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm flex items-center justify-between gap-4 py-1">
              <span style={{ color: entry.color }} className="font-medium">
                {entry.name}:
              </span>
              <span className="font-mono">
                {formatValue(entry.value)}
              </span>
            </p>
          ))}
        </div>
      )
    }
    return null
  }

  // Custom legend
  const CustomLegend = ({ payload }: any) => {
    if (!payload) return null;
    return (
      <div className="flex flex-wrap gap-4 justify-center pt-4">
        {payload.map((entry: any, index: number) => (
          <div key={index} className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-sm text-muted-foreground">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    );
  };

  // Separate groups by chart type
  const lineGroups = groups.filter(g => g.chartType === 'line')
  const barGroups = groups.filter(g => g.chartType === 'bar')
  const areaGroups = groups.filter(g => g.chartType === 'area')

  // Calculate domain for Y axis to ensure proper scaling
  const allValues = data.flatMap(d => 
    groups.map(g => Math.abs(d[g.id] || 0))
  )
  const maxValue = Math.max(...allValues, 0)
  const minValue = Math.min(...data.flatMap(d => groups.map(g => d[g.id] || 0)), 0)
  const yDomain = [minValue, maxValue]

  // Format Y axis ticks with appropriate scale
  const formatYAxis = (value: number) => {
    if (Math.abs(value) >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`
    } else if (Math.abs(value) >= 1000) {
      return `${(value / 1000).toFixed(0)}K`
    }
    return value.toString()
  }

  return (
    <Card className="bg-card border-none shadow-none">
      <CardHeader className="pb-2">
        <CardTitle>
          {canEdit ? (
            <EditableContent
              loggedIn={loggedIn || true}
              canEdit={canEdit}
              initialValue={title}
              onSave={(value: string) => onContentChange?.('glAccountChartTitle', value)}
              className="text-lg font-semibold text-foreground"
              isTitle={true}
              richText={false}
            />
          ) : (
            <div className="text-lg font-semibold text-foreground">{title}</div>
          )}
        </CardTitle>
        <CardDescription>
          {canEdit && description ? (
            <EditableContent
              canEdit={canEdit}
              loggedIn={loggedIn || true}
              initialValue={description || `Showing ${groups.length} account group${groups.length > 1 ? 's' : ''}`}
              onSave={(value: string) => onContentChange?.('glAccountChartDescription', value)}
              className="text-sm text-muted-foreground"
              isTitle={false}
              richText={false}
            />
          ) : (
            <div className="text-sm text-muted-foreground">
              {description || (groups.length ?
                `Showing ${groups.length} account group${groups.length > 1 ? 's' : ''}` :
                'No account groups selected')}
            </div>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="w-full" style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={data}
              margin={{ top: 20, right: 30, left: 20, bottom: 60 }}
            >
              {showGrid && (
                <CartesianGrid 
                  strokeDasharray="3 3" 
                  stroke="#E5E7EB"
                  horizontal={true}
                  vertical={true}
                />
              )}
              <XAxis 
                dataKey="period" 
                tickFormatter={formatPeriod}
                interval={0}
                angle={-45}
                textAnchor="end"
                height={60}
                tick={{ fontSize: 12, fill: '#6B7280' }}
                axisLine={{ stroke: '#E5E7EB' }}
                tickLine={{ stroke: '#E5E7EB' }}
              />
              <YAxis
                tickFormatter={formatYAxis}
                domain={yDomain}
                tick={{ fontSize: 12, fill: '#6B7280' }}
                axisLine={{ stroke: '#E5E7EB' }}
                tickLine={{ stroke: '#E5E7EB' }}
              />
              <Tooltip 
                content={<CustomTooltip />}
                cursor={{ stroke: '#E5E7EB', strokeWidth: 1 }}
              />
              {showLegend && <Legend content={<CustomLegend />} />}

              {/* Render areas first (background) */}
              {areaGroups.map(group => (
                <Area
                  key={group.id}
                  type="monotone"
                  dataKey={group.id}
                  fill={group.color}
                  stroke={group.color}
                  name={group.label || group.id.charAt(0).toUpperCase() + group.id.slice(1).replace(/([A-Z])/g, ' $1')}
                  fillOpacity={0.1}
                  strokeWidth={2}
                  dot={{
                    r: 4,
                    fill: "#fff",
                    stroke: group.color,
                    strokeWidth: 2
                  }}
                  activeDot={{
                    r: 6,
                    fill: "#fff",
                    stroke: group.color,
                    strokeWidth: 2
                  }}
                />
              ))}

              {/* Render bars */}
              {barGroups.map(group => (
                <Bar
                  key={group.id}
                  dataKey={group.id}
                  fill={group.color}
                  name={group.label || group.id.charAt(0).toUpperCase() + group.id.slice(1).replace(/([A-Z])/g, ' $1')}
                  radius={[4, 4, 0, 0]}
                  fillOpacity={0.8}
                />
              ))}

              {/* Render lines last (foreground) */}
              {lineGroups.map(group => (
                <Line
                  key={group.id}
                  type="monotone"
                  dataKey={group.id}
                  stroke={group.color}
                  name={group.label || group.id.charAt(0).toUpperCase() + group.id.slice(1).replace(/([A-Z])/g, ' $1')}
                  strokeWidth={2}
                  dot={{
                    r: 4,
                    fill: "#fff",
                    stroke: group.color,
                    strokeWidth: 2
                  }}
                  activeDot={{
                    r: 6,
                    fill: "#fff",
                    stroke: group.color,
                    strokeWidth: 2
                  }}
                />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
} 