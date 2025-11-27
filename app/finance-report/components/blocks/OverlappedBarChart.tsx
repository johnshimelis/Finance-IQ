import React, { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'

interface ChartData {
  name: string
  label: string
  currentValue: number
  previousValue: number
  change: number
  changePercent: number
  color: string
}

interface OverlappedBarChartProps {
  data: ChartData[]
  width?: number
  height?: number
  showGrid?: boolean
  comparisonMode?: 'previous' | 'next' | 'none'
  className?: string
  showXAxisLabels?: boolean
}

interface TooltipData {
  visible: boolean
  x: number
  y: number
  data: ChartData | null
}

const OverlappedBarChart: React.FC<OverlappedBarChartProps> = ({
  data,
  width,
  height = 400,
  showGrid = true,
  comparisonMode = 'none',
  className = '',
  showXAxisLabels = true
}) => {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState({ width: width || 800, height })
  const [tooltip, setTooltip] = useState<TooltipData>({
    visible: false,
    x: 0,
    y: 0,
    data: null
  })

  // Handle responsive resizing
  useEffect(() => {
    if (!containerRef.current) return

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: containerWidth } = entry.contentRect
        setDimensions(prev => ({
          ...prev,
          width: width || containerWidth
        }))
      }
    })

    resizeObserver.observe(containerRef.current)

    return () => {
      resizeObserver.disconnect()
    }
  }, [width])

  useEffect(() => {
    if (!svgRef.current || !data.length) return

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()

    const margin = { top: 30, right: 40, bottom: showXAxisLabels ? 90 : 20, left: 90 }
    const chartWidth = dimensions.width - margin.left - margin.right
    const chartHeight = dimensions.height - margin.top - margin.bottom

    const g = svg.append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`)

    // Enhanced scaling logic for mixed positive/negative values
    const allValues = data.flatMap(d => [d.currentValue, d.previousValue || 0])
    const positiveValues = allValues.filter(v => v > 0)
    const negativeValues = allValues.filter(v => v < 0)
    
    let yMin = 0
    let yMax = 0
    
    if (positiveValues.length > 0 && negativeValues.length > 0) {
      // Mixed positive and negative values
      const maxPositive = Math.max(...positiveValues)
      const minNegative = Math.min(...negativeValues)
      
      // Give each side proportional space, but ensure minimum visibility
      const positiveSpace = Math.max(maxPositive * 1.3, Math.abs(minNegative) * 0.1)
      const negativeSpace = Math.max(Math.abs(minNegative) * 1.3, maxPositive * 0.1)
      
      yMax = positiveSpace
      yMin = -negativeSpace
    } else if (positiveValues.length > 0) {
      // Only positive values
      yMax = Math.max(...positiveValues) * 1.2
      yMin = -yMax * 0.1 // Small negative space for visual balance
    } else if (negativeValues.length > 0) {
      // Only negative values
      yMin = Math.min(...negativeValues) * 1.2
      yMax = -yMin * 0.1 // Small positive space for visual balance
    }

    // Scales
    const xScale = d3.scaleBand()
      .domain(data.map(d => d.name))
      .range([0, chartWidth])
      .padding(0.3)

    const yScale = d3.scaleLinear()
      .domain([yMin, yMax])
      .range([chartHeight, 0])

    // Grid lines
    if (showGrid) {
      const gridLines = yScale.ticks(8)
      g.selectAll('.grid-line')
        .data(gridLines)
        .enter()
        .append('line')
        .attr('class', 'grid-line')
        .attr('x1', 0)
        .attr('x2', chartWidth)
        .attr('y1', d => yScale(d))
        .attr('y2', d => yScale(d))
        .attr('stroke', d => d === 0 ? '#374151' : '#f0f0f0')
        .attr('stroke-width', d => d === 0 ? 2 : 1)
        .attr('stroke-dasharray', d => d === 0 ? 'none' : '3,3')
        .attr('opacity', d => d === 0 ? 0.8 : 0.3)
    }

    // Zero line (always visible)
    const zeroY = yScale(0)
    if (!showGrid) {
      g.append('line')
        .attr('x1', 0)
        .attr('x2', chartWidth)
        .attr('y1', zeroY)
        .attr('y2', zeroY)
        .attr('stroke', '#374151')
        .attr('stroke-width', 2)
        .attr('opacity', 0.8)
    }

    // Helper function to create bars
    const createBars = (className: string, getValue: (d: ChartData) => number, getColor: (d: ChartData) => string, barWidth: number, opacity: number = 1) => {
      g.selectAll(`.${className}`)
        .data(data)
        .enter()
        .append('rect')
        .attr('class', className)
        .attr('x', d => {
          const bandWidth = xScale.bandwidth()
          const xPos = xScale(d.name)!
          return xPos + (bandWidth - barWidth) / 2
        })
        .attr('y', d => {
          const value = getValue(d)
          return value >= 0 ? yScale(value) : zeroY
        })
        .attr('width', barWidth)
        .attr('height', d => {
          const value = getValue(d)
          return Math.abs(yScale(value) - zeroY)
        })
        .attr('fill', getColor)
        .attr('opacity', opacity)
        .style('cursor', className === 'current-bar' ? 'pointer' : 'default')
    }

    // Comparison bars (background, wider, gray)
    if (comparisonMode !== 'none') {
      createBars(
        'comparison-bar',
        d => d.previousValue || 0,
        () => '#D1D5DB',
        xScale.bandwidth() * 0.8,
        0.7
      )
    }

    // Current bars (foreground, thinner, colored)
    createBars(
      'current-bar',
      d => d.currentValue,
      d => d.color,
      xScale.bandwidth() * 0.5
    )

    // Add interactivity to current bars
    g.selectAll('.current-bar')
      .on('mouseover', function(event, d) {
        d3.select(this).attr('opacity', 0.8)
        setTooltip({
          visible: true,
          x: event.pageX,
          y: event.pageY,
          data: d as ChartData
        })
      })
      .on('mouseout', function() {
        d3.select(this).attr('opacity', 1)
        setTooltip({ visible: false, x: 0, y: 0, data: null })
      })
      .on('mousemove', function(event) {
        setTooltip(prev => ({
          ...prev,
          x: event.pageX,
          y: event.pageY
        }))
      })

    // X Axis
    const xAxis = g.append('g')
      .attr('transform', `translate(0,${chartHeight})`)
      .call(d3.axisBottom(xScale))
    
    if (showXAxisLabels) {
      xAxis.selectAll('text')
        .style('text-anchor', 'end')
        .attr('dx', '-.8em')
        .attr('dy', '.15em')
        .attr('transform', 'rotate(-45)')
        .style('font-size', '12px')
        .style('fill', '#6B7280')
    } else {
      xAxis.selectAll('text').remove()
    }

    // Y Axis
    const formatValue = (domainValue: d3.NumberValue) => {
      const value = Number(domainValue)
      if (Math.abs(value) >= 1000000) {
        return `${(value / 1000000).toFixed(1)}M`
      } else if (Math.abs(value) >= 1000) {
        return `${(value / 1000).toFixed(0)}K`
      }
      return value.toString()
    }

    g.append('g')
      .call(d3.axisLeft(yScale).tickFormat(formatValue))
      .selectAll('text')
      .style('font-size', '12px')
      .style('fill', '#6B7280')

    // Axis styling
    g.selectAll('.domain, .tick line')
      .attr('stroke', '#E5E7EB')

  }, [data, dimensions, showGrid, comparisonMode, showXAxisLabels])

  return (
    <div ref={containerRef} className={`w-full ${className}`}>
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        className="overflow-visible"
      />
      
      {/* Tooltip */}
      {tooltip.visible && tooltip.data && (
        <div
          className="fixed z-50 bg-gray-900 text-white text-xs rounded-lg px-3 py-2 shadow-lg pointer-events-none"
          style={{
            left: tooltip.x + 10,
            top: tooltip.y - 10,
            transform: 'translate(0, -100%)'
          }}
        >
          <div className="font-medium">{tooltip.data.label}</div>
          <div className="text-muted-foreground dark:text-muted-foreground">
            Current: {new Intl.NumberFormat('en-US', {
              style: 'currency',
              currency: 'USD',
              minimumFractionDigits: 0,
              maximumFractionDigits: 0
            }).format(tooltip.data.currentValue)}
          </div>
          {comparisonMode !== 'none' && (
            <>
              <div className="text-muted-foreground dark:text-muted-foreground">
                Previous: {new Intl.NumberFormat('en-US', {
                  style: 'currency',
                  currency: 'USD',
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0
                }).format(tooltip.data.previousValue)}
              </div>
              <div className={`${
                tooltip.data.changePercent > 0 ? 'text-green-400' :
                tooltip.data.changePercent < 0 ? 'text-red-400' :
                'text-muted-foreground dark:text-muted-foreground'
              }`}>
                Change: {tooltip.data.changePercent > 0 ? '+' : ''}{tooltip.data.changePercent.toFixed(1)}%
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default OverlappedBarChart 