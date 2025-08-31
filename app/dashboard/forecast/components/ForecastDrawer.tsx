'use client'

import React from 'react'
import { ChartContainer } from '@/components/ui/chart'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

// Error Boundary Component
class DrawerErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false }
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true }
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.warn('Drawer error caught:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center">
          <div className="text-muted-foreground mb-4 text-4xl">⚠️</div>
          <h3 className="text-lg font-semibold text-foreground mb-2">Something went wrong</h3>
          <p className="text-sm text-muted-foreground mb-4">
            There was an error loading the drawer content.
          </p>
          <button
            onClick={() => this.setState({ hasError: false })}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
          >
            Try Again
          </button>
        </div>
      )
    }

    return this.props.children
  }
}

interface ForecastDrawerProps {
  isOpen: boolean
  onOpenChange: (open: boolean) => void
  selectedCellData: {
    accountName: string
    accountType: string
    period: string
    value: number
    isHistorical: boolean
  } | null
  chartData: Array<{
    period: string
    value: number
  }>
  tabType: 'profit-loss' | 'balance-sheet' | 'cash-flow'
  allPeriods: string[]
  historicalPeriods: string[]
}

export default function ForecastDrawer({
  isOpen,
  onOpenChange,
  selectedCellData,
  chartData,
  tabType,
  allPeriods,
  historicalPeriods
}: ForecastDrawerProps) {
  
  // Helper function to format currency
  const formatCurrency = (value: number) => {
    if (value === 0) return '$0'
    return value < 0 
      ? `($${Math.abs(value).toLocaleString()})` 
      : `$${value.toLocaleString()}`
  }

  // Get tab-specific title
  const getTabTitle = () => {
    if (tabType === 'profit-loss') return 'Income Statement'
    if (tabType === 'balance-sheet') return 'Balance Sheet'
    if (tabType === 'cash-flow') return 'Cash Flow Statement'
    return 'Financial Statement'
  }

  // Get account description based on tab type
  const getAccountDescription = () => {
    if (!selectedCellData) return ''
    
    if (tabType === 'profit-loss') {
      return `${selectedCellData.period} • ${selectedCellData.isHistorical ? 'Historical' : 'Forecast'}`
    } else if (tabType === 'balance-sheet') {
      // Balance Sheet specific descriptions
      const accountType = selectedCellData.accountType.toLowerCase()
      if (accountType.includes('cash') || accountType.includes('bank')) {
        return `${selectedCellData.period} • Cash & Bank Balances`
      } else if (accountType.includes('receivable') || accountType.includes('ar')) {
        return `${selectedCellData.period} • Accounts Receivable`
      } else if (accountType.includes('payable') || accountType.includes('ap')) {
        return `${selectedCellData.period} • Accounts Payable`
      } else if (accountType.includes('inventory') || accountType.includes('inv')) {
        return `${selectedCellData.period} • Inventory`
      } else if (accountType.includes('equity')) {
        return `${selectedCellData.period} • Equity`
      } else {
        return `${selectedCellData.period} • ${selectedCellData.accountType}`
      }
    } else if (tabType === 'cash-flow') {
      // Cash Flow specific descriptions
      const accountType = selectedCellData.accountType.toLowerCase()
      if (accountType.includes('operating')) {
        return `${selectedCellData.period} • Operating Activities`
      } else if (accountType.includes('investing')) {
        return `${selectedCellData.period} • Investing Activities`
      } else if (accountType.includes('financing')) {
        return `${selectedCellData.period} • Financing Activities`
      } else if (accountType.includes('netincome')) {
        return `${selectedCellData.period} • Net Income`
      } else if (accountType.includes('depreciation')) {
        return `${selectedCellData.period} • Depreciation & Amortization`
      } else if (accountType.includes('workingcapital')) {
        return `${selectedCellData.period} • Working Capital Changes`
      } else if (accountType.includes('capex')) {
        return `${selectedCellData.period} • Capital Expenditures`
      } else if (accountType.includes('debt')) {
        return `${selectedCellData.period} • Debt Activities`
      } else if (accountType.includes('dividends')) {
        return `${selectedCellData.period} • Dividend Payments`
      } else {
        return `${selectedCellData.period} • ${selectedCellData.accountType}`
      }
    }
    return `${selectedCellData.period} • ${selectedCellData.accountType}`
  }

  // Get trend analysis description
  const getTrendDescription = () => {
    if (tabType === 'profit-loss') {
      return 'Revenue and expense trends over time'
    } else if (tabType === 'balance-sheet') {
      return 'Balance sheet account trends over time'
    } else if (tabType === 'cash-flow') {
      return 'Cash flow trends and liquidity analysis'
    }
    return 'Financial trends over time'
  }

  return (
    <>
      {/* Mobile Overlay - Only show on mobile devices */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-[9999998] md:hidden"
          onClick={() => onOpenChange(false)}
        />
      )}
      
      {/* Right Side Drawer - Only render when open */}
      {isOpen && (
        <div 
          className="w-96 bg-card shadow-xl border-l border-border transform transition-transform duration-300 ease-in-out translate-x-0"
          style={{ 
            height: 'calc(100vh - 64px)', // Subtract navbar height
            minHeight: 'calc(100vh - 64px)' // Ensure minimum height
          }}
        >
          <DrawerErrorBoundary>
            {/* Header */}
            <div className="border-b border-border bg-muted p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-foreground">
                  {selectedCellData?.accountName}
                </h2>
                <button 
                  onClick={() => onOpenChange(false)}
                  className="rounded-md p-1 hover:bg-secondary"
                >
                  <svg className="h-5 w-5 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="text-sm text-muted-foreground">
                {getAccountDescription()}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {selectedCellData && (
                <div className="space-y-6">
                  {/* Chart */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-foreground">Trend Analysis</h3>
                    <p className="text-xs text-muted-foreground">{getTrendDescription()}</p>
                    <div className="h-48 w-full">
                      {(() => {
                        try {
                          // Split data into historical and forecasted parts
                          const splitIndex = historicalPeriods.length
                          
                          // Prepare chart data with separate values for historical and forecasted
                          const enhancedChartData = chartData.map((point, index) => ({
                            ...point,
                            historicalValue: index < splitIndex ? point.value : null,
                            forecastedValue: index >= splitIndex - 1 ? point.value : null, // Start from splitIndex - 1 for continuity
                          }))
                          
                          return (
                            <div className="space-y-3">
                              <ChartContainer
                                config={{
                                  historicalValue: {
                                    color: "#0074C7",
                                  },
                                  forecastedValue: {
                                    color: "#59C1E8",
                                  },
                                }}
                              >
                                <LineChart data={enhancedChartData}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                                  {/* Hidden X and Y axes */}
                                  <XAxis 
                                    dataKey="period" 
                                    hide={true}
                                  />
                                  <YAxis 
                                    hide={true}
                                  />
                                  <Tooltip 
                                    formatter={(value: number, name: string) => {
                                      if (value === null) return [null, '']
                                      const label = name === 'historicalValue' ? 'Historical' : 'Forecasted'
                                      return [`$${value.toLocaleString()}`, label]
                                    }}
                                    labelFormatter={(label) => `Period: ${label}`}
                                    contentStyle={{
                                      backgroundColor: 'white',
                                      border: '1px solid #e5e7eb',
                                      borderRadius: '8px',
                                      boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                                    }}
                                  />
                                  {/* Historical Line - Solid */}
                                  <Line 
                                    type="monotone" 
                                    dataKey="historicalValue" 
                                    stroke="#0074C7" 
                                    strokeWidth={2}
                                    dot={false}
                                    activeDot={{ r: 5, stroke: '#0074C7', strokeWidth: 2 }}
                                    connectNulls={false}
                                  />
                                  {/* Forecasted Line - Dashed */}
                                  <Line 
                                    type="monotone" 
                                    dataKey="forecastedValue" 
                                    stroke="#59C1E8" 
                                    strokeWidth={2}
                                    strokeDasharray="5 5"
                                    dot={{ fill: '#59C1E8', strokeWidth: 2, r: 3 }}
                                    activeDot={{ r: 5, stroke: '#59C1E8', strokeWidth: 2 }}
                                    connectNulls={false}
                                  />
                                </LineChart>
                              </ChartContainer>
                              
                              {/* Legend */}
                              <div className="flex items-center justify-center gap-6 text-xs">
                                <div className="flex items-center gap-2">
                                  <div className="w-4 h-0.5 bg-[#0074C7]"></div>
                                  <span className="text-muted-foreground">Actual</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <svg width="16" height="2" className="overflow-visible">
                                    <line
                                      x1="0"
                                      y1="1"
                                      x2="16"
                                      y2="1"
                                      stroke="#59C1E8"
                                      strokeWidth="2"
                                      strokeDasharray="3 2"
                                    />
                                  </svg>
                                  <span className="text-muted-foreground">Forecasted</span>
                                </div>
                              </div>
                            </div>
                          )
                        } catch (error) {
                          console.warn('Chart rendering failed:', error)
                          return (
                            <div className="h-full w-full flex items-center justify-center bg-muted rounded-lg border border-border">
                              <div className="text-center">
                                <div className="text-muted-foreground mb-2">📊</div>
                                <p className="text-sm text-muted-foreground">Chart unavailable</p>
                                <p className="text-xs text-muted-foreground">Data visualization temporarily disabled</p>
                              </div>
                            </div>
                          )
                        }
                      })()}
                    </div>
                  </div>

                  {/* Baseline Information */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-foreground">Baseline</h3>
                    <div className="rounded-lg border border-border bg-muted p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Current Value</span>
                        <span className="text-lg font-semibold text-foreground">
                          {formatCurrency(selectedCellData.value || 0)}
                        </span>
                      </div>
                      {!selectedCellData.isHistorical && (
                        <div className="mt-2 flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Forecast Period</span>
                          <span className="text-sm font-medium text-blue-600 dark:text-blue-400">{selectedCellData.period}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Account Details */}
                  <div className="space-y-3">
                    <h3 className="text-sm font-medium text-foreground">Account Details</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Account Type:</span>
                        <span className="font-medium text-foreground">{selectedCellData.accountType}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Category:</span>
                        <span className="font-medium text-foreground">{selectedCellData.accountName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Data Type:</span>
                        <span className="font-medium text-foreground">
                          {selectedCellData.isHistorical ? 'Historical Values' : 'Forecasted Values'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Statement:</span>
                        <span className="font-medium text-foreground">{getTabTitle()}</span>
                      </div>
                    </div>
                  </div>
                  {/* Tab-specific additional information */}
                  {tabType === 'balance-sheet' && (
                    <div className="space-y-3">
                      <h3 className="text-sm font-medium text-foreground">Balance Sheet Impact</h3>
                      <div className="rounded-lg border border-border bg-blue-50 dark:bg-blue-900/20 p-4">
                        <p className="text-sm text-blue-800 dark:text-blue-300">
                          Balance sheet accounts are calculated based on historical data and changes from the income statement. 
                          Forecast values represent projected balances based on business operations.
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            

            <div className="border-t border-border bg-muted p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">Total</span>
                <span className="text-lg font-semibold text-foreground">
                  {formatCurrency(selectedCellData?.value || 0)}
                </span>
              </div>
            </div>
          </DrawerErrorBoundary>
        </div>
      )}
    </>
  )
} 