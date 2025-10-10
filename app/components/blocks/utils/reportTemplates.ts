import { Block } from '../types/blocks'

export interface ReportTemplate {
  id: string
  name: string
  description: string
  category: 'standard' | 'executive' | 'analysis' | 'custom'
  estimatedTime: string
  features: string[]
  blocks: string[]
}

// Block size configuration matching BlockEditor exactly
const blockSizes: Record<string, { defaultWidth: number; defaultHeight: number }> = {
  text: { defaultWidth: 3, defaultHeight: 2 },
  executiveSummary: { defaultWidth: 12, defaultHeight: 12 },
  individualMetric: { defaultWidth: 3, defaultHeight: 2 },
  groupedMetrics: { defaultWidth: 12, defaultHeight: 4 },
  metrics: { defaultWidth: 12, defaultHeight: 4 },
  incomeStatement: { defaultWidth: 12, defaultHeight: 8 },
  balanceSheet: { defaultWidth: 12, defaultHeight: 8 },
  cashFlow: { defaultWidth: 12, defaultHeight: 8 },
  revenueChart: { defaultWidth: 6, defaultHeight: 6 },
  kpiResults: { defaultWidth: 12, defaultHeight: 8 },
  kpiProfitabilityChart: { defaultWidth: 6, defaultHeight: 6 },
  kpiProfitabilityTable: { defaultWidth: 6, defaultHeight: 6 },
  kpiLiquidityChart: { defaultWidth: 6, defaultHeight: 6 },
  kpiLiquidityTable: { defaultWidth: 6, defaultHeight: 6 },
  kpiEfficiencyChart: { defaultWidth: 6, defaultHeight: 6 },
  kpiEfficiencyTable: { defaultWidth: 6, defaultHeight: 6 },
  quarterlyTable: { defaultWidth: 12, defaultHeight: 6 },
  financialAnalysis: { defaultWidth: 12, defaultHeight: 8 },
  futureOutlook: { defaultWidth: 12, defaultHeight: 6 },
  banner: { defaultWidth: 12, defaultHeight: 2 },
  expensesChart: { defaultWidth: 6, defaultHeight: 6 },
  cogsChart: { defaultWidth: 6, defaultHeight: 6 }
}

// Function to calculate grid positions for blocks with custom sizes per template
function calculateBlockPositions(
  blocks: Block[],
  customSizes?: Record<string, { defaultWidth: number; defaultHeight: number }>
): Block[] {
  const gridWidth = 12 // 12-column grid system
  const sizes = customSizes || blockSizes
  const positionedBlocks = [...blocks]

  // Sort blocks by position to maintain order
  positionedBlocks.sort((a, b) => a.position - b.position)

  let currentRow = 0
  let currentX = 0

  return positionedBlocks.map((block) => {
    const blockWidth = sizes[block.type]?.defaultWidth || 6
    const blockHeight = sizes[block.type]?.defaultHeight || 4

    // If block doesn't fit in current row, move to next row
    if (currentX + blockWidth > gridWidth) {
      currentRow += 1
      currentX = 0
    }

    const positionedBlock = {
      ...block,
      x: currentX,
      y: currentRow,
      w: blockWidth,
      h: blockHeight
    }

    // Update position for next block
    currentX += blockWidth

    // If we've filled the row, move to next row
    if (currentX >= gridWidth) {
      currentRow += 1
      currentX = 0
    }

    return positionedBlock
  })
}

// Template-specific block size configurations
const templateBlockSizes: Record<string, Record<string, { defaultWidth: number; defaultHeight: number }>> = {
  'monthly-kpi': {
    ...blockSizes,
    // Override sizes for this specific template
    metrics: { defaultWidth: 12, defaultHeight: 3 },
    revenueChart: { defaultWidth: 6, defaultHeight: 5 },
    kpiProfitabilityChart: { defaultWidth: 6, defaultHeight: 5 },
    kpiProfitabilityTable: { defaultWidth: 12, defaultHeight: 4 }
  },
  'performance-dashboard': {
    ...blockSizes,
    metrics: { defaultWidth: 12, defaultHeight: 3 },
    revenueChart: { defaultWidth: 6, defaultHeight: 5 },
    kpiProfitabilityChart: { defaultWidth: 6, defaultHeight: 6 },
    quarterlyTable: { defaultWidth: 12, defaultHeight: 5 }
  },
  'board-presentation': {
    ...blockSizes,
    // futureOutlook width 6 to appear side by side with revenueChart (width 6)
    futureOutlook: { defaultWidth: 6, defaultHeight: 6 }
  },
  'budget-variance': {
    ...blockSizes,
    // futureOutlook width 6 to appear side by side with revenueChart (width 6)
    futureOutlook: { defaultWidth: 6, defaultHeight: 6 }
  }
  // Add more template-specific configurations as needed
}

// Function to generate blocks based on template
export function generateBlocksFromTemplate(templateId: string): Block[] {
  const generateId = () => `block-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`

  switch (templateId) {
    case 'monthly-standard':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 0,
          title: 'Executive Summary',
          description: 'Key highlights and performance overview',
          content: 'This monthly report provides a comprehensive overview of our financial performance. Key highlights include strong revenue growth, improved operational efficiency, and strategic progress across all business units.'
        },
        {
          id: generateId(),
          type: 'kpiResults',
          position: 1,
          title: 'KPI Results',
          description: 'Comprehensive KPI metrics with sparklines and trends'
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 2,
          metrics: {
            q4Revenue: '$1.4M',
            profitMargin: '31.5%',
            yoyGrowth: '15%',
            roi: '24%'
          }
        },
        {
          id: generateId(),
          type: 'incomeStatement',
          position: 2,
          title: 'Income Statement Analysis',
          description: 'Detailed breakdown of revenue, expenses, and profitability'
        },
        {
          id: generateId(),
          type: 'balanceSheet',
          position: 3,
          title: 'Balance Sheet Overview',
          description: 'Assets, liabilities, and equity analysis'
        },
        {
          id: generateId(),
          type: 'cashFlow',
          position: 4,
          title: 'Cash Flow Statement',
          description: 'Operating, investing, and financing activities'
        },
        {
          id: generateId(),
          type: 'futureOutlook',
          position: 5,
          title: 'Future Outlook & Projections',
          description: 'Strategic outlook and growth expectations',
          content: 'Looking ahead, we anticipate continued growth driven by market expansion, product innovation, and operational excellence initiatives.'
        }
      ] as Block[])

    case 'quarterly-executive':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'banner',
          position: 0,
          text: 'Quarterly Executive Summary',
          backgroundColor: '#3B82F6',
          textColor: '#FFFFFF',
          alignment: 'center'
        },
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 1,
          title: 'Executive Summary',
          description: 'Quarterly performance highlights',
          content: 'This quarter demonstrates exceptional performance across all key metrics. Revenue growth exceeded expectations, operational efficiency improved significantly, and strategic initiatives are delivering measurable results.'
        },
        {
          id: generateId(),
          type: 'kpiResults',
          position: 2,
          title: 'KPI Results',
          description: 'Comprehensive KPI metrics with sparklines and trends'
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 3,
          metrics: {
            q4Revenue: '$2.1M',
            profitMargin: '28.5%',
            yoyGrowth: '18%',
            roi: '32%'
          }
        },

        {
          id: generateId(),
          type: 'quarterlyTable',
          position: 3,
          title: 'Quarterly Performance Summary',
          description: 'Key financial metrics by quarter',
          headers: {
            period: 'Quarter',
            revenue: 'Revenue',
            netIncome: 'Net Income',
            grossProfitMargin: 'Profit Margin'
          },
          data: []
        },
        {
          id: generateId(),
          type: 'revenueChart',
          position: 4,
          title: 'Revenue Growth Trajectory',
          description: 'Consistent growth demonstrating market opportunity',
          chartType: 'area',
          chartColor: '#10b981',
          showLegend: true,
          showGrid: true,
          metricsToShow: ['revenue', 'grossProfit']
        },
        {
          id: generateId(),
          type: 'futureOutlook',
          position: 4,
          title: 'Strategic Outlook',
          description: 'Next quarter priorities and projections',
          content: 'Strategic priorities for the upcoming quarter include market expansion, product development, and operational scaling to support continued growth trajectory.'
        }
      ] as Block[])

    case 'revenue-analysis':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 0,
          title: 'Revenue Analysis Overview',
          description: 'Comprehensive revenue performance analysis',
          content: 'This detailed revenue analysis examines performance trends, growth drivers, and revenue optimization opportunities across all business segments.'
        },
        {
          id: generateId(),
          type: 'kpiResults',
          position: 1,
          title: 'KPI Results',
          description: 'Comprehensive KPI metrics with sparklines and trends'
        },
        {
          id: generateId(),
          type: 'financialAnalysis',
          position: 2,
          revenueTitle: 'Revenue Performance',
          revenueDescription: 'Detailed revenue breakdown and growth analysis',
          revenueContent: 'Revenue performance shows strong growth across core segments with particular strength in our primary revenue streams.',
          expenseTitle: 'Cost Analysis',
          expenseDescription: 'Revenue-related cost structure analysis',
          expenseContent: 'Cost management remains effective with improved gross margins and optimized revenue generation costs.'
        },
        {
          id: generateId(),
          type: 'revenueChart',
          position: 2,
          title: 'Revenue Growth Trends',
          description: 'Visual analysis of revenue growth patterns',
          chartType: 'line',
          chartColor: '#3b82f6',
          showLegend: true,
          showGrid: true,
          metricsToShow: ['revenue', 'grossProfit', 'netProfit']
        },
        {
          id: generateId(),
          type: 'revenueChart',
          position: 3,
          title: 'Monthly Revenue Distribution',
          description: 'Visual analysis of revenue distribution',
          chartType: 'bar',
          chartColor: '#3b82f6',
          showLegend: true,
          showGrid: true,
          metricsToShow: ['revenue']
        }
      ] as Block[])

    case 'expense-analysis':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 0,
          title: 'Expense Analysis Overview',
          description: 'Comprehensive expense management and cost control analysis',
          content: 'This detailed expense analysis examines spending patterns, cost optimization opportunities, and expense management effectiveness across all operational areas.'
        },
        {
          id: generateId(),
          type: 'kpiResults',
          position: 1,
          title: 'KPI Results',
          description: 'Comprehensive KPI metrics with sparklines and trends'
        },
        {
          id: generateId(),
          type: 'financialAnalysis',
          position: 2,
          revenueTitle: 'Revenue Context',
          revenueDescription: 'Revenue performance for expense ratio analysis',
          revenueContent: 'Revenue performance provides context for expense ratios and cost management effectiveness.',
          expenseTitle: 'Expense Management',
          expenseDescription: 'Detailed expense breakdown and cost control analysis',
          expenseContent: 'Operating expenses demonstrate effective cost management with optimized spending across all major categories and improved expense-to-revenue ratios.'
        },
        {
          id: generateId(),
          type: 'expensesChart',
          position: 3,
          title: 'Expense Trends Analysis',
          description: 'Visual analysis of expense patterns and cost management effectiveness',
          chartConfig: {
            chartType: 'line',
            showLegend: true,
            showGrid: true,
            showSummary: true,
            metricsToShow: ['expenses', 'expensesPercentage'],
            dateRange: { startMonth: '', endMonth: '' },
            metricsConfig: {
              expenses: { chartType: 'line', color: '#f59e0b' },
              expensesPercentage: { chartType: 'line', color: '#f97316' }
            }
          }
        },
        {
          id: generateId(),
          type: 'cogsChart',
          position: 4,
          title: 'Cost of Goods Sold Analysis',
          description: 'COGS trends and direct cost management',
          chartConfig: {
            chartType: 'bar',
            showLegend: true,
            showGrid: true,
            showSummary: true,
            metricsToShow: ['cogs', 'cogsPercentage'],
            dateRange: { startMonth: '', endMonth: '' },
            metricsConfig: {
              cogs: { chartType: 'bar', color: '#ef4444' },
              cogsPercentage: { chartType: 'line', color: '#dc2626' }
            }
          }
        },
        {
          id: generateId(),
          type: 'expensesChart',
          position: 4,
          title: 'Expense Efficiency Ratios',
          description: 'Expense ratio analysis and trends',
          chartConfig: {
            chartType: 'bar',
            showLegend: true,
            showGrid: true,
            showSummary: true,
            metricsToShow: ['expenses', 'expensesPercentage'],
            dateRange: { startMonth: '', endMonth: '' },
            metricsConfig: {
              expenses: { chartType: 'bar', color: '#f59e0b' },
              expensesPercentage: { chartType: 'line', color: '#f97316' }
            }
          }
        }
      ] as Block[])

    case 'kpi-dashboard':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'banner',
          position: 0,
          text: 'KPI Dashboard',
          backgroundColor: '#10b981',
          textColor: '#FFFFFF',
          alignment: 'center'
        },
        {
          id: generateId(),
          type: 'kpiProfitabilityChart',
          position: 1,
          title: 'Profitability Metrics',
          description: 'Key profitability indicators over time',
          chartConfig: {
            chartType: 'line',
            chartColor: '#10b981',
            showLegend: true,
            showGrid: true,
            metricsToShow: ['revenue', 'grossProfit', 'operatingProfit', 'grossProfitMargin', 'operatingProfitMargin'],
            metricsConfig: {
              revenue: {
                chartType: 'line',
                color: '#22c55e'
              },
              grossProfit: {
                chartType: 'line',
                color: '#16a34a'
              },
              operatingProfit: {
                chartType: 'line',
                color: '#3b82f6'
              },
              grossProfitMargin: {
                chartType: 'line',
                color: '#10b981'
              },
              operatingProfitMargin: {
                chartType: 'line',
                color: '#059669'
              }
            }
          }
        },
        {
          id: generateId(),
          type: 'kpiLiquidityChart',
          position: 2,
          title: 'Liquidity Metrics',
          description: 'Key liquidity indicators over time',
          chartConfig: {
            chartType: 'line',
            chartColor: '#3b82f6',
            showLegend: true,
            showGrid: true,
            metricsToShow: ['currentRatio', 'quickRatio', 'cashRatio'],
            metricsConfig: {
              currentRatio: {
                chartType: 'line',
                color: '#3b82f6'
              },
              quickRatio: {
                chartType: 'line',
                color: '#2563eb'
              },
              cashRatio: {
                chartType: 'line',
                color: '#0ea5e9'
              }
            }
          }
        },
        {
          id: generateId(),
          type: 'kpiEfficiencyChart',
          position: 3,
          title: 'Efficiency Metrics',
          description: 'Key efficiency indicators over time',
          chartConfig: {
            chartType: 'line',
            chartColor: '#10b981',
            showLegend: true,
            showGrid: true,
            metricsToShow: ['assetTurnover', 'returnOnEquity'],
            metricsConfig: {
              assetTurnover: {
                chartType: 'line',
                color: '#3b82f6'
              },
              returnOnEquity: {
                chartType: 'line',
                color: '#10b981'
              }
            }
          }
        },
        {
          id: generateId(),
          type: 'kpiProfitabilityTable',
          position: 4,
          title: 'Profitability KPIs',
          description: 'Detailed profitability metrics with comparison',
          tableConfig: {
            showSummary: true,
            showTable: true,
            metricsToShow: ['revenue', 'grossProfit', 'operatingProfit', 'grossProfitMargin', 'operatingProfitMargin']
          }
        },
        {
          id: generateId(),
          type: 'kpiLiquidityTable',
          position: 5,
          title: 'Liquidity KPIs',
          description: 'Detailed liquidity metrics with comparison',
          tableConfig: {
            showSummary: true,
            showTable: true,
            metricsToShow: ['currentRatio', 'quickRatio', 'cashRatio']
          }
        },
        {
          id: generateId(),
          type: 'kpiEfficiencyTable',
          position: 6,
          title: 'Efficiency KPIs',
          description: 'Detailed efficiency metrics with comparison',
          tableConfig: {
            showSummary: true,
            showTable: true,
            metricsToShow: ['assetTurnover', 'returnOnEquity']
          }
        }
      ] as Block[])

    case 'investor-presentation':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'banner',
          position: 0,
          text: 'Investor Presentation - Financial Overview',
          backgroundColor: '#6366F1',
          textColor: '#FFFFFF',
          alignment: 'center'
        },
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 1,
          title: 'Investment Highlights',
          description: 'Key performance indicators and growth metrics',
          content: 'Our company demonstrates strong financial performance with consistent growth, improving margins, and strategic market positioning that creates significant value for investors.'
        },
        {
          id: generateId(),
          type: 'kpiResults',
          position: 2,
          title: 'KPI Results',
          description: 'Comprehensive KPI metrics with sparklines and trends'
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 3,
          metrics: {
            q4Revenue: '$2.4M',
            profitMargin: '32%',
            yoyGrowth: '25%',
            roi: '38%'
          }
        },

        {
          id: generateId(),
          type: 'quarterlyTable',
          position: 4,
          title: 'Financial Performance Summary',
          description: 'Key metrics showing strong fundamentals',
          headers: {
            period: 'Period',
            revenue: 'Revenue',
            netIncome: 'Net Income',
            grossProfitMargin: 'Growth Rate'
          },
          data: []
        },
        {
          id: generateId(),
          type: 'revenueChart',
          position: 5,
          title: 'Revenue Growth Trajectory',
          description: 'Consistent growth demonstrating market opportunity'
        },
        {
          id: generateId(),
          type: 'futureOutlook',
          position: 5,
          title: 'Growth Strategy & Projections',
          description: 'Investment thesis and growth opportunities',
          content: 'Our strategic roadmap targets significant market expansion with projected 40% revenue growth over the next 24 months through product innovation, market penetration, and strategic partnerships.'
        }
      ] as Block[])

    case 'cash-flow-focus':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 0,
          title: 'Cash Flow Analysis',
          description: 'Comprehensive cash flow performance review',
          content: 'This analysis provides detailed insights into our cash flow performance, liquidity position, and working capital management effectiveness.'
        },
        {
          id: generateId(),
          type: 'kpiResults',
          position: 1,
          title: 'KPI Results',
          description: 'Comprehensive KPI metrics with sparklines and trends'
        },
        {
          id: generateId(),
          type: 'cashFlow',
          position: 2,
          title: 'Cash Flow Statement',
          description: 'Operating, investing, and financing cash flows'
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 3,
          metrics: {
            q4Revenue: '$1.8M',
            profitMargin: '24%',
            yoyGrowth: '12%',
            roi: '28%'
          }
        },
        {
          id: generateId(),
          type: 'quarterlyTable',
          position: 4,
          title: 'Cash Flow Analysis by Activity',
          description: 'Breakdown of cash flow by activity type',
          headers: {
            period: 'Activity Type',
            revenue: 'Current Period',
            netIncome: 'Previous Period',
            grossProfitMargin: 'Change'
          },
          data: []
        },
        {
          id: generateId(),
          type: 'futureOutlook',
          position: 5,
          title: 'Cash Flow Projections',
          description: 'Future cash flow expectations and liquidity planning',
          content: 'Projected cash flows remain strong with positive operating cash flow trends. Planned investments will support growth while maintaining healthy liquidity ratios.'
        }
      ] as Block[])

    case 'performance-dashboard':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 0,
          title: 'Performance Dashboard Overview',
          description: 'Comprehensive performance metrics and analysis',
          content: 'This dashboard provides a comprehensive overview of performance metrics and key indicators across all business areas.'
        },
        {
          id: generateId(),
          type: 'kpiResults',
          position: 1,
          title: 'KPI Results',
          description: 'Comprehensive KPI metrics with sparklines and trends'
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 2,
          layout: 'grid',
          cardsPerRow: 4,
          cardSize: 'medium',
          availableCards: [],
          metrics: {
            q4Revenue: '$1.9M',
            profitMargin: '29%',
            yoyGrowth: '17%',
            roi: '31%'
          }
        },

        {
          id: generateId(),
          type: 'revenueChart',
          position: 3,
          title: 'Performance Trends',
          description: 'Visual performance indicators',
          chartConfig: {
            chartType: 'bar',
            chartColor: '#8b5cf6',
            showLegend: false,
            showGrid: true,
            metricsToShow: ['revenue', 'netProfit']
          }
        },
        {
          id: generateId(),
          type: 'kpiProfitabilityChart',
          position: 4,
          title: 'Key Performance Indicators',
          description: 'Performance metrics over time',
          chartConfig: {
            chartType: 'line',
            chartColor: '#3b82f6',
            showLegend: true,
            showGrid: true,
            metricsToShow: ['revenue', 'grossProfit', 'operatingProfit'],
            metricsConfig: {
              revenue: {
                chartType: 'line',
                color: '#3b82f6'
              },
              grossProfit: {
                chartType: 'line',
                color: '#10b981'
              },
              operatingProfit: {
                chartType: 'line',
                color: '#f59e0b'
              }
            }
          }
        },
        {
          id: generateId(),
          type: 'quarterlyTable',
          position: 5,
          title: 'Performance Metrics',
          description: 'Quarterly performance summary',
          headers: {
            period: 'Quarter',
            revenue: 'Revenue',
            netIncome: 'Efficiency',
            grossProfitMargin: 'Growth'
          },
          data: []
        }
      ], templateBlockSizes['performance-dashboard'])

    case 'board-presentation':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'banner',
          position: 0,
          text: 'Board Meeting Report',
          backgroundColor: '#475569',
          textColor: '#FFFFFF',
          alignment: 'center'
        },
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 1,
          title: 'Executive Summary',
          description: 'Board-level summary of performance and strategic initiatives',
          content: 'This board report provides a comprehensive overview of our financial performance, strategic initiatives, and key risks for the current period.'
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 2,
          layout: 'grid',
          cardsPerRow: 4,
          cardSize: 'medium',
          availableCards: [],
          metrics: {
            q4Revenue: '$3.2M',
            profitMargin: '35%',
            yoyGrowth: '28%',
            roi: '42%'
          }
        },
        {
          id: generateId(),
          type: 'quarterlyTable',
          position: 3,
          title: 'Quarterly Performance',
          description: 'Board governance metrics and KPIs',
          headers: {
            period: 'Quarter',
            revenue: 'Revenue',
            netIncome: 'Net Income',
            grossProfitMargin: 'ROE'
          },
          data: []
        },
        {
          id: generateId(),
          type: 'revenueChart',
          position: 4,
          title: 'Strategic Performance',
          description: 'Key initiatives and performance trends'
        },
        {
          id: generateId(),
          type: 'futureOutlook',
          position: 4,
          title: 'Strategic Outlook',
          description: 'Board initiatives and market outlook',
          content: 'Strategic focus remains on sustainable growth, risk management, and stakeholder value creation through disciplined execution of our growth strategy.'
        }
      ], templateBlockSizes['board-presentation'])

    case 'budget-variance':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 0,
          title: 'Budget vs Actual Summary',
          description: 'Overview of budget performance and key variances',
          content: 'This report analyzes actual performance against budgeted targets, highlighting significant variances and providing explanations for deviations.'
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 1,
          layout: 'grid',
          cardsPerRow: 4,
          cardSize: 'medium',
          availableCards: [],
          metrics: {
            q4Revenue: '$675K',
            profitMargin: '30%',
            yoyGrowth: '14%',
            roi: '35%'
          }
        },
        {
          id: generateId(),
          type: 'quarterlyTable',
          position: 2,
          title: 'Budget Variance Analysis',
          description: 'Comparison of budgeted vs actual performance',
          headers: {
            period: 'Category',
            revenue: 'Budget',
            netIncome: 'Actual',
            grossProfitMargin: 'Variance %'
          },
          data: []
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 3,
          layout: 'grid',
          cardsPerRow: 4,
          cardSize: 'medium',
          availableCards: [],
          metrics: {
            q4Revenue: '$675K',
            profitMargin: '30%',
            yoyGrowth: '14%',
            roi: '35%'
          }
        },
        {
          id: generateId(),
          type: 'revenueChart',
          position: 4,
          title: 'Variance Trends',
          description: 'Budget variance patterns over time',
          chartConfig: {
            chartType: 'bar',
            chartColor: '#3b82f6',
            showLegend: true,
            showGrid: true,
            metricsToShow: ['revenue', 'grossProfit', 'netProfit']
          }
        }

      ], templateBlockSizes['budget-variance'])

    case 'tax-preparation':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'incomeStatement',
          position: 0,
          title: 'Income Statement',
          description: 'Revenue and expense summary for tax purposes'
        },
        {
          id: generateId(),
          type: 'balanceSheet',
          position: 1,
          title: 'Balance Sheet',
          description: 'Assets, liabilities, and equity positions'
        },
        {
          id: generateId(),
          type: 'quarterlyTable',
          position: 2,
          title: 'Tax Deductions Summary',
          description: 'Summary of key tax deductions and benefits',
          headers: {
            period: 'Category',
            revenue: 'Amount',
            netIncome: 'Tax Benefit',
            grossProfitMargin: 'Notes'
          },
          data: []
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 3,
          metrics: {
            q4Revenue: '$2.1M',
            profitMargin: '26%',
            yoyGrowth: '11%',
            roi: '29%'
          }
        }
      ] as Block[])

    case 'loan-application':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 0,
          title: 'Business Overview',
          description: 'Company profile and loan purpose',
          content: 'This comprehensive financial package supports our loan application by demonstrating strong financial performance, solid cash flow generation, and clear repayment capacity.'
        },
        {
          id: generateId(),
          type: 'incomeStatement',
          position: 1,
          title: 'Income Statement',
          description: 'Revenue and profitability analysis'
        },
        {
          id: generateId(),
          type: 'balanceSheet',
          position: 2,
          title: 'Balance Sheet',
          description: 'Financial position and collateral assets'
        },
        {
          id: generateId(),
          type: 'cashFlow',
          position: 3,
          title: 'Cash Flow Statement',
          description: 'Cash generation and debt service coverage'
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 4,
          metrics: {
            q4Revenue: '$2.8M',
            profitMargin: '33%',
            yoyGrowth: '19%',
            roi: '36%'
          }
        },
        {
          id: generateId(),
          type: 'futureOutlook',
          position: 5,
          title: 'Business Projections',
          description: 'Future performance and repayment capacity',
          content: 'Projected cash flows support loan repayment with healthy debt service coverage ratios. Business growth plan provides multiple revenue streams for risk mitigation.'
        }
      ] as Block[])

    case 'monthly-kpi':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'metrics',
          position: 0,
          layout: 'grid',
          cardsPerRow: 4,
          cardSize: 'medium',
          availableCards: [],
          metrics: {
            q4Revenue: '$650K',
            profitMargin: '31%',
            yoyGrowth: '16%',
            roi: '33%'
          }
        },

        {
          id: generateId(),
          type: 'revenueChart',
          position: 2,
          title: 'Monthly KPI Trends',
          description: 'Key performance indicator tracking'
        },
        {
          id: generateId(),
          type: 'kpiProfitabilityChart',
          position: 2,
          title: 'Goal Achievement',
          description: 'Monthly goal achievement tracking',
          chartConfig: {
            chartType: 'line',
            chartColor: '#3b82f6',
            showLegend: true,
            showGrid: true,
            metricsToShow: ['revenue', 'grossProfit', 'operatingProfit'],
            metricsConfig: {
              revenue: {
                chartType: 'line',
                color: '#3b82f6'
              },
              grossProfit: {
                chartType: 'line',
                color: '#10b981'
              },
              operatingProfit: {
                chartType: 'line',
                color: '#f59e0b'
              }
            }
          }
        },
        {
          id: generateId(),
          type: 'kpiProfitabilityTable',
          position: 3,
          title: 'KPI Scorecard',
          description: 'Monthly performance metrics with targets',
          tableConfig: {
            showSummary: true,
            showTable: true,
            metricsToShow: ['revenue', 'grossProfit', 'operatingProfit', 'grossProfitMargin', 'operatingProfitMargin']
          }
        }
      ], templateBlockSizes['monthly-kpi'])

    case 'efficiency-dashboard':
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 0,
          title: 'Efficiency Analysis Dashboard',
          description: 'Comprehensive overview of operational efficiency metrics',
          content: 'This dashboard provides a detailed analysis of key efficiency metrics including asset turnover, return on equity, and inventory turnover. These metrics help evaluate how effectively the company is using its resources to generate revenue and profit.'
        },
        {
          id: generateId(),
          type: 'kpiEfficiencyChart',
          position: 1,
          title: 'Efficiency Metrics Trends',
          description: 'Visual analysis of efficiency metrics over time',
          chartConfig: {
            showLegend: true,
            showGrid: true,
            metricsToShow: ['assetTurnover', 'returnOnEquity', 'inventoryTurnover'],
            metricsConfig: {
              assetTurnover: { chartType: 'line', color: '#3b82f6' },
              returnOnEquity: { chartType: 'line', color: '#10b981' },
              inventoryTurnover: { chartType: 'line', color: '#0ea5e9' }
            }
          }
        },
        {
          id: generateId(),
          type: 'kpiEfficiencyTable',
          position: 2,
          title: 'Efficiency KPI Summary',
          description: 'Detailed breakdown of efficiency metrics and targets',
          tableConfig: {
            showSummary: true,
            showTable: true,
            metricsToShow: ['assetTurnover', 'returnOnEquity', 'inventoryTurnover'],
            metricsConfig: {
              assetTurnover: { target: 1.0 },
              returnOnEquity: { target: 15.0 },
              inventoryTurnover: { target: 5.0 }
            }
          }
        },
        {
          id: generateId(),
          type: 'quarterlyTable',
          position: 3,
          title: 'Efficiency Benchmarks',
          description: 'Comparison against industry standards',
          headers: {
            period: 'Metric',
            revenue: 'Industry Average',
            netIncome: 'Company',
            grossProfitMargin: 'Variance'
          },
          data: []
        },
        {
          id: generateId(),
          type: 'text',
          position: 4,
          content: 'Efficiency metrics demonstrate how effectively the company is using its assets, equity, and inventory to generate revenue and profit. Higher values generally indicate better operational efficiency and resource utilization.',
          style: 'paragraph'
        }
      ] as Block[])

    default:
      // Default template with basic blocks
      return calculateBlockPositions([
        {
          id: generateId(),
          type: 'executiveSummary',
          position: 0,
          title: 'Executive Summary',
          description: 'Report overview and key highlights',
          content: 'This report provides a comprehensive analysis of our financial performance and strategic progress.'
        },
        {
          id: generateId(),
          type: 'metrics',
          position: 1,
          metrics: {
            q4Revenue: '$1.4M',
            profitMargin: '25%',
            yoyGrowth: '12%',
            roi: '22%'
          }
        }
      ] as Block[])
  }
}

// Function to get template by ID
export function getTemplateById(templateId: string): ReportTemplate | null {
  const templates = [
    {
      id: 'monthly-standard',
      name: 'Monthly Financial Report',
      description: 'Comprehensive monthly financial overview',
      category: 'standard' as const,
      estimatedTime: '5 min',
      features: ['Income Statement', 'Balance Sheet', 'Cash Flow', 'Key Metrics'],
      blocks: ['executiveSummary', 'metrics', 'incomeStatement', 'balanceSheet', 'cashFlow']
    },
    {
      id: 'quarterly-executive',
      name: 'Quarterly Executive Summary',
      description: 'High-level quarterly performance summary',
      category: 'executive' as const,
      estimatedTime: '3 min',
      features: ['Executive Summary', 'Key Metrics', 'Performance Charts'],
      blocks: ['banner', 'executiveSummary', 'metrics', 'revenueChart']
    },
    {
      id: 'revenue-analysis',
      name: 'Revenue Analysis Report',
      description: 'Deep dive into revenue streams and growth',
      category: 'analysis' as const,
      estimatedTime: '4 min',
      features: ['Revenue Charts', 'Growth Analysis', 'Trend Analysis'],
      blocks: ['executiveSummary', 'financialAnalysis', 'revenueChart']
    },
    // {
    //   id: 'expense-analysis',
    //   name: 'Expense Analysis Report',
    //   description: 'Comprehensive expense management and cost control analysis',
    //   category: 'analysis' as const,
    //   estimatedTime: '5 min',
    //   features: ['Expense Charts', 'Cost Analysis', 'COGS Tracking', 'Efficiency Ratios'],
    //   blocks: ['executiveSummary', 'financialAnalysis', 'expensesChart', 'cogsChart']
    // },
    {
      id: 'investor-presentation',
      name: 'Investor Presentation',
      description: 'Professional report for investor meetings',
      category: 'executive' as const,
      estimatedTime: '6 min',
      features: ['Investment Highlights', 'Growth Metrics', 'Strategic Outlook'],
      blocks: ['banner', 'executiveSummary', 'metrics', 'revenueChart']
    },
    {
      id: 'cash-flow-focus',
      name: 'Cash Flow Analysis',
      description: 'Detailed cash flow and liquidity analysis',
      category: 'analysis' as const,
      estimatedTime: '4 min',
      features: ['Cash Flow Statement', 'Liquidity Analysis', 'Working Capital'],
      blocks: ['executiveSummary', 'cashFlow', 'metrics']
    },
    {
      id: 'performance-dashboard',
      name: 'Performance Dashboard',
      description: 'Visual dashboard with KPIs and metrics',
      category: 'analysis' as const,
      estimatedTime: '3 min',
      features: ['Visual Charts', 'KPI Metrics', 'Performance Indicators', 'Profitability Analysis'],
      blocks: ['metrics', 'kpiProfitabilityChart', 'kpiProfitabilityTable', 'revenueChart', 'graph', 'chart']
    },
    {
      id: 'board-presentation',
      name: 'Board Meeting Report',
      description: 'Executive-level report for board meetings',
      category: 'custom' as const,
      estimatedTime: '7 min',
      features: ['Executive Summary', 'Strategic Initiatives', 'Risk Analysis'],
      blocks: ['banner', 'executiveSummary', 'metrics', 'quarterlyTable']
    },
    {
      id: 'budget-variance',
      name: 'Budget vs Actual Report',
      description: 'Budget performance and variance analysis',
      category: 'custom' as const,
      estimatedTime: '5 min',
      features: ['Budget Comparison', 'Variance Analysis', 'Performance Metrics'],
      blocks: ['executiveSummary', 'customTable', 'chart', 'graph']
    },
    {
      id: 'tax-preparation',
      name: 'Tax Preparation Summary',
      description: 'Financial summary for tax preparation',
      category: 'custom' as const,
      estimatedTime: '4 min',
      features: ['Income Summary', 'Deduction Analysis', 'Tax Metrics'],
      blocks: ['incomeStatement', 'balanceSheet', 'customTable']
    },
    {
      id: 'loan-application',
      name: 'Loan Application Package',
      description: 'Comprehensive package for loan applications',
      category: 'custom' as const,
      estimatedTime: '6 min',
      features: ['Financial Statements', 'Cash Flow Analysis', 'Repayment Capacity'],
      blocks: ['executiveSummary', 'incomeStatement', 'balanceSheet', 'cashFlow']
    },
    {
      id: 'monthly-kpi',
      name: 'Monthly KPI Report',
      description: 'Monthly tracking of key performance indicators',
      category: 'custom' as const,
      estimatedTime: '3 min',
      features: ['KPI Metrics', 'Goal Tracking', 'Performance Scorecard'],
      blocks: ['metrics', 'revenueChart', 'graph', 'customTable']
    },
    // {
    //   id: 'efficiency-dashboard',
    //   name: 'Efficiency Metrics Dashboard',
    //   description: 'Comprehensive analysis of operational efficiency',
    //   category: 'analysis' as const,
    //   estimatedTime: '4 min',
    //   features: ['Efficiency Charts', 'Asset Utilization', 'ROE Analysis', 'Inventory Turnover'],
    //   blocks: ['executiveSummary', 'kpiEfficiencyChart', 'kpiEfficiencyTable', 'customTable']
    // }
  ]

  return templates.find(t => t.id === templateId) || null
}

// Export the templates array for use in other components
export const reportTemplates: ReportTemplate[] = [
  {
    id: 'monthly-standard',
    name: 'Monthly Financial Report',
    description: 'Comprehensive monthly financial overview',
    category: 'standard' as const,
    estimatedTime: '5 min',
    features: ['Income Statement', 'Balance Sheet', 'Cash Flow', 'Key Metrics'],
    blocks: ['executiveSummary', 'metrics', 'incomeStatement', 'balanceSheet', 'cashFlow']
  },
  {
    id: 'quarterly-executive',
    name: 'Quarterly Executive Summary',
    description: 'High-level quarterly performance summary',
    category: 'executive' as const,
    estimatedTime: '3 min',
    features: ['Executive Summary', 'Key Metrics', 'Performance Charts'],
    blocks: ['banner', 'executiveSummary', 'metrics', 'revenueChart']
  },
  {
    id: 'revenue-analysis',
    name: 'Revenue Analysis Report',
    description: 'Deep dive into revenue streams and growth',
    category: 'analysis' as const,
    estimatedTime: '4 min',
    features: ['Revenue Charts', 'Growth Analysis', 'Trend Analysis'],
    blocks: ['executiveSummary', 'financialAnalysis', 'revenueChart']
  },
  // {
  //   id: 'expense-analysis',
  //   name: 'Expense Analysis Report',
  //   description: 'Comprehensive expense management and cost control analysis',
  //   category: 'analysis' as const,
  //   estimatedTime: '5 min',
  //   features: ['Expense Charts', 'Cost Analysis', 'COGS Tracking', 'Efficiency Ratios'],
  //   blocks: ['executiveSummary', 'financialAnalysis', 'expensesChart', 'cogsChart']
  // },
  {
    id: 'investor-presentation',
    name: 'Investor Presentation',
    description: 'Professional report for investor meetings',
    category: 'executive' as const,
    estimatedTime: '6 min',
    features: ['Investment Highlights', 'Growth Metrics', 'Strategic Outlook'],
    blocks: ['banner', 'executiveSummary', 'metrics', 'revenueChart']
  },
  {
    id: 'cash-flow-focus',
    name: 'Cash Flow Analysis',
    description: 'Detailed cash flow and liquidity analysis',
    category: 'analysis' as const,
    estimatedTime: '4 min',
    features: ['Cash Flow Statement', 'Liquidity Analysis', 'Working Capital'],
    blocks: ['executiveSummary', 'cashFlow', 'metrics']
  },
  {
    id: 'performance-dashboard',
    name: 'Performance Dashboard',
    description: 'Visual dashboard with KPIs and metrics',
    category: 'analysis' as const,
    estimatedTime: '3 min',
    features: ['Visual Charts', 'KPI Metrics', 'Performance Indicators', 'Profitability Analysis'],
    blocks: ['metrics', 'kpiProfitabilityChart', 'kpiProfitabilityTable', 'revenueChart', 'graph', 'chart']
  },
  {
    id: 'board-presentation',
    name: 'Board Meeting Report',
    description: 'Executive-level report for board meetings',
    category: 'custom' as const,
    estimatedTime: '7 min',
    features: ['Executive Summary', 'Strategic Initiatives', 'Risk Analysis'],
    blocks: ['banner', 'executiveSummary', 'metrics', 'quarterlyTable']
  },
  {
    id: 'budget-variance',
    name: 'Budget vs Actual Report',
    description: 'Budget performance and variance analysis',
    category: 'custom' as const,
    estimatedTime: '5 min',
    features: ['Budget Comparison', 'Variance Analysis', 'Performance Metrics'],
    blocks: ['executiveSummary', 'customTable', 'chart', 'graph']
  },
  {
    id: 'tax-preparation',
    name: 'Tax Preparation Summary',
    description: 'Financial summary for tax preparation',
    category: 'custom' as const,
    estimatedTime: '4 min',
    features: ['Income Summary', 'Deduction Analysis', 'Tax Metrics'],
    blocks: ['incomeStatement', 'balanceSheet', 'customTable']
  },
  {
    id: 'loan-application',
    name: 'Loan Application Package',
    description: 'Comprehensive package for loan applications',
    category: 'custom' as const,
    estimatedTime: '6 min',
    features: ['Financial Statements', 'Cash Flow Analysis', 'Repayment Capacity'],
    blocks: ['executiveSummary', 'incomeStatement', 'balanceSheet', 'cashFlow']
  },
  {
    id: 'monthly-kpi',
    name: 'Monthly KPI Report',
    description: 'Monthly tracking of key performance indicators',
    category: 'custom' as const,
    estimatedTime: '3 min',
    features: ['KPI Metrics', 'Goal Tracking', 'Performance Scorecard'],
    blocks: ['metrics', 'revenueChart', 'graph', 'customTable']
  },
  // {
  //   id: 'efficiency-dashboard',
  //   name: 'Efficiency Metrics Dashboard',
  //   description: 'Comprehensive analysis of operational efficiency',
  //   category: 'analysis' as const,
  //   estimatedTime: '4 min',
  //   features: ['Efficiency Charts', 'Asset Utilization', 'ROE Analysis', 'Inventory Turnover'],
  //   blocks: ['executiveSummary', 'kpiEfficiencyChart', 'kpiEfficiencyTable', 'customTable']
  // }
] 