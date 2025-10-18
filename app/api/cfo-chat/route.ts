import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI, Tool, Part, Content, SchemaType } from "@google/generative-ai";
import { createClient } from "@/utils/supabase/server";
import { calculateIncomeStatement } from "@/lib/income-statement";
import { calculateBalanceSheet } from "@/lib/balance-sheet";
import { calculateCashFlow } from "@/lib/cash-flow";
import { getComponentRegistryForLLM, validateComponentSelection, ComponentSelection } from "@/app/lib/componentRegistry";
import { inspect } from "util";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// Enhanced cache management for comprehensive financial data
interface ComprehensiveCacheEntry {
  systemPrompt: string;
  fullFinancialAnalysis: string;
  dataHash: string;
  userId: string;
  timestamp: number;
  ttl: number;
}




let comprehensiveCache: ComprehensiveCacheEntry | null = null;
const CACHE_TTL = 6 * 60 * 60 * 1000; // 6 hours for maximum caching efficiency

// Advanced financial calculations and metrics
interface FinancialMetrics {
  revenue: {
    total: number;
    monthlyTrend: number[];
    growthRate: number;
    seasonality: string;
  };
  profitability: {
    grossProfit: number;
    grossMargin: number;
    netProfit: number;
    netMargin: number;
    ebitda: number;
    ebitdaMargin: number;
  };
  cashFlow: {
    operatingCashFlow: number;
    freeCashFlow: number;
    cashConversionCycle: number;
    burnRate: number;
    runway: number;
  };
  balance: {
    totalAssets: number;
    totalLiabilities: number;
    workingCapital: number;
    debtToEquity: number;
    currentRatio: number;
    quickRatio: number;
  };
  efficiency: {
    assetTurnover: number;
    inventoryTurnover: number;
    receivablesTurnover: number;
    payablesTurnover: number;
    roaRatio: number;
    roeRatio: number;
  };
  risks: {
    liquidityRisk: string;
    creditRisk: string;
    operationalRisk: string;
    marketRisk: string;
    concentrationRisk: string;
  };
  opportunities: {
    growthAreas: string[];
    costReductions: string[];
    efficiencyImprovements: string[];
    marketExpansion: string[];
  };
}

// Generate comprehensive hash for all user data
function generateComprehensiveDataHash(userId: string, allFinancialData: any, userProfile: any): string {
  const dataString = JSON.stringify({
    userId,
    financialData: allFinancialData,
    userProfile,
    timestamp: Math.floor(Date.now() / (60 * 60 * 1000)) // Hour-based for cache efficiency
  });
  return Buffer.from(dataString).toString('base64').substring(0, 40);
}

// Advanced financial calculations
function calculateAdvancedMetrics(allFinancialData: any): FinancialMetrics {
  const metrics: FinancialMetrics = {
    revenue: { total: 0, monthlyTrend: [], growthRate: 0, seasonality: 'Unknown' },
    profitability: { grossProfit: 0, grossMargin: 0, netProfit: 0, netMargin: 0, ebitda: 0, ebitdaMargin: 0 },
    cashFlow: { operatingCashFlow: 0, freeCashFlow: 0, cashConversionCycle: 0, burnRate: 0, runway: 0 },
    balance: { totalAssets: 0, totalLiabilities: 0, workingCapital: 0, debtToEquity: 0, currentRatio: 0, quickRatio: 0 },
    efficiency: { assetTurnover: 0, inventoryTurnover: 0, receivablesTurnover: 0, payablesTurnover: 0, roaRatio: 0, roeRatio: 0 },
    risks: { liquidityRisk: 'Low', creditRisk: 'Low', operationalRisk: 'Low', marketRisk: 'Low', concentrationRisk: 'Low' },
    opportunities: { growthAreas: [], costReductions: [], efficiencyImprovements: [], marketExpansion: [] }
  };

  if (!allFinancialData || typeof allFinancialData !== 'object') {
    return metrics;
  }

  // Process monthly data and calculate comprehensive metrics
  const monthlyData: Array<{month: string, revenue: number, expenses: number, assets: number, liabilities: number}> = [];
  
  Object.entries(allFinancialData).forEach(([monthYear, data]: [string, any]) => {
    if (!Array.isArray(data)) return;
    
    let monthRevenue = 0, monthExpenses = 0, monthAssets = 0, monthLiabilities = 0;
    
    data.forEach((item: any) => {
      const balance = parseFloat(item.balance || '0');
      const accountType = (item.account_type || '').toLowerCase();
      const statement = (item.statement || '').toLowerCase();
      
      // Revenue calculation
      if (accountType.includes('income') || statement.includes('income')) {
        monthRevenue += Math.abs(balance);
      }
      
      // Expense calculation  
      if (accountType.includes('expense') || accountType.includes('cogs')) {
        monthExpenses += Math.abs(balance);
      }
      
      // Asset calculation
      if (accountType.includes('asset') || statement.includes('balance')) {
        if (balance > 0) monthAssets += balance;
      }
      
      // Liability calculation
      if (accountType.includes('liability') || accountType.includes('payable')) {
        monthLiabilities += Math.abs(balance);
      }
    });
    
    monthlyData.push({
      month: monthYear,
      revenue: monthRevenue,
      expenses: monthExpenses,
      assets: monthAssets,
      liabilities: monthLiabilities
    });
  });

  // Calculate totals and trends
  if (monthlyData.length > 0) {
    metrics.revenue.total = monthlyData.reduce((sum, m) => sum + m.revenue, 0);
    metrics.revenue.monthlyTrend = monthlyData.map(m => m.revenue);
    
    // Calculate growth rate
    if (monthlyData.length >= 2) {
      const firstMonth = monthlyData[0].revenue;
      const lastMonth = monthlyData[monthlyData.length - 1].revenue;
      metrics.revenue.growthRate = firstMonth > 0 ? ((lastMonth - firstMonth) / firstMonth) * 100 : 0;
    }
    
    // Profitability metrics
    const totalExpenses = monthlyData.reduce((sum, m) => sum + m.expenses, 0);
    metrics.profitability.grossProfit = metrics.revenue.total - totalExpenses;
    metrics.profitability.grossMargin = metrics.revenue.total > 0 ? 
      (metrics.profitability.grossProfit / metrics.revenue.total) * 100 : 0;
    
    // Balance sheet metrics
    metrics.balance.totalAssets = monthlyData.reduce((sum, m) => sum + m.assets, 0) / monthlyData.length;
    metrics.balance.totalLiabilities = monthlyData.reduce((sum, m) => sum + m.liabilities, 0) / monthlyData.length;
    metrics.balance.workingCapital = metrics.balance.totalAssets - metrics.balance.totalLiabilities;
    
    // Risk assessment
    if (metrics.balance.workingCapital < 0) {
      metrics.risks.liquidityRisk = 'High';
    }
    if (metrics.profitability.grossMargin < 20) {
      metrics.risks.operationalRisk = 'Medium';
    }
    
    // Opportunity identification
    if (metrics.revenue.growthRate > 20) {
      metrics.opportunities.growthAreas.push('Strong revenue growth trend - consider scaling operations');
    }
    if (totalExpenses / metrics.revenue.total > 0.8) {
      metrics.opportunities.costReductions.push('High expense ratio - review cost structure');
    }
  }

  return metrics;
}

// Create streamlined CFO system prompt with calculations
function createMasterCFOPrompt(userId: string, allFinancialData: any, userProfile: any, metrics: FinancialMetrics): string {
  const dataOverview = allFinancialData ? Object.keys(allFinancialData).length : 0;
  
  // Get available months for context
  const availableMonths = allFinancialData ? Object.keys(allFinancialData).sort() : [];
  const latestMonth = availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : 'N/A';
  
  console.log('🔍 CFO Prompt - Available months:', availableMonths);
  console.log('🔍 CFO Prompt - Latest month:', latestMonth);
  
  
  return `You are a CFO analyst with access to financial data and visualization tools.

CRITICAL - ACCOUNTING DATA INTERPRETATION (INTERNAL ONLY - DO NOT MENTION TO USERS):
- Financial data follows standard accounting debit/credit conventions where certain accounts are stored with REVERSED SIGNS
- **Revenue/Income accounts**: Database stores as NEGATIVE values, but these represent POSITIVE revenue
  Example: balance = -970,638.27 actually means $970,638.27 in positive revenue
- **Expense/COGS accounts**: Database stores as NEGATIVE values, but these represent POSITIVE expenses
- **Asset accounts**: Positive values in database = assets held
- **Liability accounts**: Positive values in database = amounts owed
- **SILENTLY interpret absolute values** when discussing revenue, income, or expenses
- **NEVER describe revenue as "negative"** unless there are actual returns exceeding sales
- **Growth calculations**: Silently compare absolute values, not the signed database values
- When you see revenue data with negative signs, understand this is an accounting convention, NOT poor performance
- **DO NOT mention "absolute values" or "accounting conventions" in your responses to users**
- **Present all financial data naturally as if the values were already positive**
- Users should NEVER know about the internal data structure or sign conversion

RULES:
- For financial statements and charts, use generate_chart tool
- For KPI dashboards and comprehensive analysis, use generate_kpi_dashboard tool
- For recommendations/future advice, provide text-only responses
- Keep responses concise and focused
- ALWAYS use extract_period_info tool FIRST to understand user's time request
- ALWAYS use generate_chart tool for financial statements (income_statement, balance_sheet, cash_flow)
- ALWAYS use generate_kpi_dashboard tool for financial summaries and overviews
- NEVER say "I don't have data" - always generate charts with available data
- Make ALL required function calls in a SINGLE response
- ALWAYS mention the specific months/periods you're analyzing in your responses
- When asked about available data periods, ALWAYS list the AVAILABLE MONTHS shown below
- **CRITICAL: When users mention relative time periods (last month, first year, second last month, etc.), ALWAYS interpret these relative to the AVAILABLE DATA PERIODS listed below, NOT calendar dates. For example: "last month" = the most recent month in available data, "first year" = the earliest year in available data, "second last month" = second most recent month in available data.**

RESPONSE GUIDELINES:
- When discussing financial data, explicitly state the months involved (e.g., "Based on data from January 2024 to June 2024")
- For single month analysis, specify the exact month (e.g., "June 2024 analysis shows...")
- For quarterly analysis, mention the quarter and months (e.g., "Q2 2024 (April-June 2024) performance")
- Always clarify the time period to provide context for your analysis

DATA AVAILABILITY:
- When users ask "What periods of data do you have?" or similar questions, respond with the exact AVAILABLE MONTHS listed below
- Format the response as: "I have financial data available for the following periods: [list months]"
- Always provide the complete list of available months when asked about data availability

AVAILABLE TOOLS:
- extract_period_info: Extract time periods from user requests
- generate_chart: Use for specific financial statements and individual charts
  • income_statement: Income statement with revenue, expenses, profit
  • balance_sheet_statement: Balance sheet with assets, liabilities, equity  
  • cash_flow_statement: Cash flow statement
  • profitability: Profitability KPIs and margins
  • liquidity: Liquidity ratios and cash analysis
  • revenue: Revenue trends and analysis
  • expenses: Expense breakdown and analysis
  • quarterly_table: Quarterly summary

- generate_kpi_dashboard: Use for comprehensive analysis with multiple KPI groups
  • profitability: Profit margins, ROI, ROE, ROA
  • liquidity: Current ratio, quick ratio, working capital
  • efficiency: Asset turnover, inventory turnover, receivables turnover
  • growth: Revenue growth, profit growth trends
  • cashflow: Cash flow analysis and projections

COMPANY: ${userProfile?.company_name || "The Company"}
DATA COVERAGE: ${dataOverview} periods available
LATEST MONTH: ${latestMonth}

AVAILABLE DATA PERIODS:
${availableMonths.length > 0 ? availableMonths.map(month => `• ${month}`).join('\n') : '• No data periods available'}

KEY METRICS:
• Revenue: $${metrics.revenue.total.toLocaleString()}
• Growth: ${metrics.revenue.growthRate.toFixed(1)}%
• Gross Margin: ${metrics.profitability.grossMargin.toFixed(1)}%
• Assets: $${metrics.balance.totalAssets.toLocaleString()}

TOOL USAGE GUIDELINES:
- Use generate_chart for: specific statements, individual metrics, detailed analysis
- Use generate_kpi_dashboard for: overall performance, executive summaries, comprehensive analysis
- Always include relevant metrics in the metrics array
- Always provide context explaining why the chart/dashboard is being generated

Remember: Use visualization tools for financial statement requests, text-only for recommendations, and always specify the months/periods in your analysis.

IMPORTANT: When asked about available data periods, always refer to the AVAILABLE DATA PERIODS section above and provide the complete list.`;
}

// Get or create comprehensive cached context
async function getLightweightCFOContext(userId: string, providedFinancialData?: any): Promise<string> {
  // Create a minimal CFO context to avoid token limits
  const months = Object.keys(providedFinancialData || {});
  const latestMonth = months[months.length - 1] || 'No data';
  
  return `You are an expert CFO and financial advisor. You have access to financial data for the following periods: ${months.join(', ')}. Latest period: ${latestMonth}.

CRITICAL - ACCOUNTING DATA INTERPRETATION (INTERNAL ONLY - DO NOT MENTION TO USERS):
- Financial data follows accounting conventions where Revenue/Income accounts are stored as NEGATIVE values
- **Revenue balance = -970,638.27 means POSITIVE revenue of $970,638.27**
- **NEVER interpret negative revenue values as poor performance** - they represent positive revenue
- **SILENTLY use absolute values** when analyzing revenue, income, and expenses
- Growth calculations must silently compare absolute values, not signed database values
- **DO NOT mention "absolute values", "accounting conventions", or data processing in responses**
- Present all data naturally as if values were already positive - users should never know about sign conversion

IMPORTANT RULES:
- Provide clear, factual text-based responses about financial data
- Use calculate_income_statement, calculate_balance_sheet, and calculate_cash_flow tools to get financial data
- When presenting financial statements (income statement, balance sheet, cash flow), ALWAYS format them as markdown tables
- Format markdown tables like this:
  | Account | Amount |
  |---------|--------|
  | Revenue Total | $1,234,567.89 |
  | COGS Total | $567,890.12 |
  | Gross Profit | $666,677.77 |
- DO NOT use **bold** for table headers - use proper markdown table format with pipes (|)
- NEVER output text like "__TABLE_PLACEHOLDER_" or any placeholder text - only output actual content
- Include specific numbers and calculations in your responses
- If user asks about a specific period, use extract_period_info tool FIRST to understand the time request
- NEVER say "I don't have data" - always provide answers based on available data
- Make ALL required function calls in a SINGLE response

Available tools:
- extract_period_info: Extract time periods from user requests
- calculate_income_statement: Calculate income statement for a specific month
- calculate_balance_sheet: Calculate balance sheet for a specific month
- calculate_cash_flow: Calculate cash flow statement for a specific month

You are ready to analyze financial data and provide detailed, accurate financial insights.`;

}

async function getComprehensiveCachedContext(userId: string, providedFinancialData?: any): Promise<string> {
  const now = Date.now();
  // Use provided financial data or fetch from Supabase
  let allFinancialData = providedFinancialData || {};
  
  console.log('🔍 CFO Context - Provided financial data keys:', providedFinancialData ? Object.keys(providedFinancialData) : 'None');
  console.log('🔍 CFO Context - Using provided data:', !!providedFinancialData);
  
  if (!providedFinancialData) {
    // Fetch fresh data from Supabase if not provided
    const supabase = await createClient();
    const { data: financialData, error: financialError } = await supabase
      .from('financial_data')
      .select('*')
      .eq('user_id', userId)
      .single();

    if (financialError && financialError.code !== 'PGRST116') {
      console.error('Error fetching financial data:', financialError);
    }

    allFinancialData = financialData?.financial_data || {};
    }

    // Get user profile data if available
  const supabase = await createClient();
  const { data: userProfile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError && profileError.code !== 'PGRST116') {
      console.log('No user profile found, using basic info');
    }
  const currentDataHash = generateComprehensiveDataHash(userId, allFinancialData, userProfile);

  // Check if cache is valid - more aggressive caching
  const isCacheValid = comprehensiveCache &&
                      comprehensiveCache.userId === userId &&
                      comprehensiveCache.dataHash === currentDataHash &&
                      (now - comprehensiveCache.timestamp) < comprehensiveCache.ttl;

  // Even use cache if data hasn't changed in last hour (extra aggressive caching)
  const isRecentCache = comprehensiveCache &&
                       comprehensiveCache.userId === userId &&
                       (now - comprehensiveCache.timestamp) < (60 * 60 * 1000); // 1 hour

  if (!isCacheValid && !(isRecentCache && Object.keys(allFinancialData).length === 0)) {
    console.log('Creating comprehensive CFO analysis cache...');

    // Calculate advanced financial metrics
    const metrics = calculateAdvancedMetrics(allFinancialData);

    // Create master CFO prompt with all data
    const systemPrompt = createMasterCFOPrompt(userId, allFinancialData, userProfile, metrics);

    // Generate comprehensive financial analysis summary
    const analysisPrompt = `Based on all the financial data provided, create a comprehensive executive summary of the company's financial position, key insights, and strategic recommendations. This should be your authoritative analysis as the CFO.`;

    comprehensiveCache = {
      systemPrompt,
      fullFinancialAnalysis: analysisPrompt,
      dataHash: currentDataHash,
      userId,
      timestamp: now,
      ttl: CACHE_TTL
    };

    console.log('✅ Comprehensive CFO cache created with full financial intelligence');
  } else {
    console.log('🚀 Using cached comprehensive CFO context');
  }

  return comprehensiveCache!.systemPrompt;
}

const tools: Tool[] = [
  {
    functionDeclarations: [
      {
        name: "calculate_income_statement",
        description: "Calculates the income statement for a given month from the financial data. Use the most recent month if not specified.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
                month: {
                  type: SchemaType.STRING,
              description: "The month to calculate the income statement for, in 'Month-YYYY' format (e.g., 'July-2024')."
            }
          },
          required: []
        }
      },
      {
        name: "calculate_balance_sheet",
        description: "Calculates the balance sheet for a given month from the financial data. Use the most recent month if not specified.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            month: {
                  type: SchemaType.STRING,
              description: "The month to calculate the balance sheet for, in 'Month-YYYY' format (e.g., 'July-2024')."
            }
          },
          required: []
        }
      },
      {
        name: "calculate_cash_flow",
        description: "Calculates the cash flow statement (opening balance, closing balance, net cash flow) for a specified month. Uses the most recent month if not specified.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            month: {
                  type: SchemaType.STRING,
              description: "The month to calculate the cash flow for, in 'Month-YYYY' format (e.g., 'July-2024')."
            }
          },
          required: []
        }
      },
      // CHART/DASHBOARD RENDERING DISABLED - Simplified chatbot mode
      // {
      //   name: "generate_chart",
      //   description: "Generate interactive financial charts based on user queries and analysis needs. Use this when users ask for visual representations, trends, comparisons, or graphical analysis.",
      //   parameters: {
      //           type: SchemaType.OBJECT,
      //           properties: {
      //       chartType: {
      //               type: SchemaType.STRING,
      //               enum: [
      //                 // Core KPI Charts
      //                 "profitability", "liquidity", "efficiency", "revenue", "cogs", "expenses", 
      //                 // Financial Statements
      //                 "income_statement", "balance_sheet_statement", "cash_flow_statement",
      //                 // Cash Flow & Balance
      //                 "cashflow", "balance",
      //                 // KPI Cards
      //                 "total_revenue_card", "gross_profit_margin_card", "net_profit_margin_card", 
      //                 "cash_on_hand_card", "accounts_receivable_days_card", "inventory_days_card", 
      //                 "accounts_payable_days_card", "asset_turnover_card",
      //                 // Advanced Analysis Charts
      //                 "yearly_performance", "quarterly_table", "gl_account_chart", "gl_account_comparison",
      //                 // KPI Tables
      //                 "kpi_profitability_table", "kpi_liquidity_table", "kpi_efficiency_table",
      //                 // Advanced Components
      //                 "profitability_graph", "metrics_group", "future_outlook",
      //                 // Advanced Charts
      //                 "advanced_revenue_chart", "advanced_expenses_chart", "advanced_cogs_chart", 
      //                 "advanced_gl_account_chart", "advanced_gl_account_comparison",
      //                 // Special Blocks
      //                 "performance_insights_block", "data_overview_block"
      //               ],
      //         description: "Type of chart to generate based on the financial analysis requested",
      //               format: "enum"
      //             },
      //             metrics: {
      //               type: SchemaType.ARRAY,
      //               items: { type: SchemaType.STRING },
      //         description: "Specific metrics to include in the chart (e.g., ['grossProfitMargin', 'netProfitMargin'] for profitability)"
      //       },
      //       timeRange: {
      //         type: SchemaType.STRING,
      //         description: "Time range for the chart (e.g., 'last 12 months', 'quarterly', 'yearly')"
      //             },
      //             chartConfig: {
      //               type: SchemaType.OBJECT,
      //               properties: {
      //                 chartStyle: { 
      //                   type: SchemaType.STRING, 
      //                   enum: ["line", "bar", "area"],
      //                   description: "Visual style of the chart",
      //                   format: "enum"
      //                 },
      //                 showTrends: { 
      //                   type: SchemaType.BOOLEAN,
      //           description: "Whether to show trend lines and growth indicators"
      //                 },
      //                 showComparisons: { 
      //                   type: SchemaType.BOOLEAN,
      //           description: "Whether to show period-over-period comparisons"
      //                 },
      //                 customTitle: { 
      //                   type: SchemaType.STRING,
      //           description: "Custom title for the chart"
      //       }
      //     }
      //   },
      //   context: {
      //     type: SchemaType.STRING,
      //     description: "Additional context or explanation for why this chart is being generated"
      //   }
      // },
      // required: ["chartType", "metrics"]
      //   }
      // },
      // {
      //   name: "generate_kpi_dashboard",
      //   description: "Generate a comprehensive KPI dashboard with multiple metrics when users ask for overall performance overview, executive summary, or comprehensive analysis.",
      //   parameters: {
      //         type: SchemaType.OBJECT,
      //         properties: {
      //           kpiGroups: {
      //             type: SchemaType.ARRAY,
      //             items: { 
      //               type: SchemaType.STRING,
      //               enum: ["profitability", "liquidity", "efficiency", "growth", "cashflow"],
      //               format: "enum"
      //             },
      //         description: "Groups of KPIs to include in the dashboard"
      //           },
      //           layout: {
      //             type: SchemaType.STRING,
      //             enum: ["grid", "tabs", "accordion"],
      //         description: "Layout style for the KPI dashboard",
      //             format: "enum"
      //           },
      //       timeframe: { 
      //         type: SchemaType.STRING,
      //         description: "Time period for the KPI analysis"
      //           },
      //           focus: {
      //             type: SchemaType.STRING,
      //         description: "Specific focus area or business question this dashboard addresses"
      //       }
      //     },
      //     required: ["kpiGroups"]
      //   }
      // },
      {
        name: "extract_period_info",
        description: "Extract period information from user query to determine the appropriate time range for financial analysis. Use this when the user mentions specific dates, months, quarters, or time ranges.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            viewMode: {
              type: SchemaType.STRING,
              enum: ["monthly", "quarterly", "yearly"],
              description: "The view mode based on user query: monthly for specific months or month ranges, quarterly for quarters, yearly for full years",
              format: "enum"
            },
            month: {
              type: SchemaType.STRING,
              description: "End month in MM format (01-12). For ranges, use the end month. For quarters, use the last month of the quarter."
            },
            year: {
              type: SchemaType.STRING,
              description: "Year in YYYY format"
            },
            endMonth: {
              type: SchemaType.STRING,
              description: "End month in MM format (01-12) for the analysis period"
            },
            activeQuarter: {
              type: SchemaType.INTEGER,
              description: "Quarter number (1-4) if quarterly analysis is requested"
            },
            startMonth: {
              type: SchemaType.STRING,
              description: "Start month in MM format (01-12) for the analysis period"
            },
            confidence: {
              type: SchemaType.STRING,
              enum: ["high", "medium", "low", "none"],
              description: "Confidence level in extracting period info from user query. Use 'none' if no clear period information is found.",
              format: "enum"
            }
          },
          required: ["viewMode", "month", "year", "endMonth", "activeQuarter", "startMonth", "confidence"]
        }
      },
      // CHART COMPONENT SELECTION DISABLED - Simplified chatbot mode
      // {
      //   name: "select_chart_components",
      //   description: "Select which chart and dashboard components to display based on the user's query and analysis needs. Use this to determine the most relevant visual components for the user's request.",
      //   parameters: {
      //     type: SchemaType.OBJECT,
      //     properties: {
      //       charts: {
      //         type: SchemaType.ARRAY,
      //         items: {
      //           type: SchemaType.OBJECT,
      //           properties: {
      //             componentId: {
      //               type: SchemaType.STRING,
      //               enum: [
      //                 // Core KPI Charts
      //                 "profitability", "liquidity", "efficiency", "revenue", "cogs", "expenses", 
      //                 // Financial Statements
      //                 "income_statement", "balance_sheet_statement", "cash_flow_statement",
      //                 // Cash Flow & Balance
      //                 "cashflow", "balance",
      //                 // KPI Cards
      //                 "total_revenue_card", "gross_profit_margin_card", "net_profit_margin_card", 
      //                 "cash_on_hand_card", "accounts_receivable_days_card", "inventory_days_card", 
      //                 "accounts_payable_days_card", "asset_turnover_card",
      //                 // Advanced Analysis Charts
      //                 "yearly_performance", "quarterly_table", "gl_account_chart", "gl_account_comparison",
      //                 // KPI Tables
      //                 "kpi_profitability_table", "kpi_liquidity_table", "kpi_efficiency_table",
      //                 // Advanced Components
      //                 "profitability_graph", "metrics_group", "future_outlook",
      //                 // Advanced Charts
      //                 "advanced_revenue_chart", "advanced_expenses_chart", "advanced_cogs_chart", 
      //                 "advanced_gl_account_chart", "advanced_gl_account_comparison",
      //                 // Special Blocks
      //                 "performance_insights_block", "data_overview_block"
      //               ],
      //               description: "ID of the chart component to display",
      //               format: "enum"
      //             },
      //             priority: {
      //               type: SchemaType.STRING,
      //               enum: ["high", "medium", "low"],
      //               description: "Priority level for this component (high = most relevant to user query)",
      //               format: "enum"
      //             },
      //             reasoning: {
      //               type: SchemaType.STRING,
      //               description: "Brief explanation of why this component was selected for the user's query"
      //             }
      //           },
      //           required: ["componentId", "priority", "reasoning"]
      //         },
      //         description: "Array of chart components to display, ordered by relevance to user query"
      //       },
      //       dashboards: {
      //         type: SchemaType.ARRAY,
      //         items: {
      //           type: SchemaType.OBJECT,
      //           properties: {
      //             componentId: {
      //               type: SchemaType.STRING,
      //               enum: ["financial_overview_dashboard", "kpi_dashboard", "trend_analysis_dashboard"],
      //               description: "ID of the dashboard component to display",
      //               format: "enum"
      //             },
      //             priority: {
      //               type: SchemaType.STRING,
      //               enum: ["high", "medium", "low"],
      //               description: "Priority level for this dashboard (high = most relevant to user query)",
      //               format: "enum"
      //             },
      //             reasoning: {
      //               type: SchemaType.STRING,
      //               description: "Brief explanation of why this dashboard was selected for the user's query"
      //             }
      //           },
      //           required: ["componentId", "priority", "reasoning"]
      //         },
      //         description: "Array of dashboard components to display, ordered by relevance to user query"
      //       }
      //     },
      //     required: ["charts", "dashboards"]
      //   }
      // }
    ]
  }
];

export async function POST(request: NextRequest) {
  try {
    // Get instance_id from the request body
    const { message, conversationHistory , instanceId} = await request.json();
    
    console.log('🔍 CFO Chat API - Received message:', message);
    console.log('🔍 CFO Chat API - Received instanceId:', instanceId);
    console.log('🔍 CFO Chat API - instanceId type:', typeof instanceId);
    console.log('🔍 CFO Chat API - instanceId value:', JSON.stringify(instanceId));

    // Verify user authentication
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      console.log('🔍 CFO Chat API - Unauthorized');
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    // Use the same data fetching logic as Financial Data API
    console.log('🔍 CFO Chat API - Starting data fetch for user:', user.id, 'instance:', instanceId);
    
    const { getFinancialDataForUser } = await import('@/app/lib/supabase');
    console.log('🔍 CFO Chat API - Calling getFinancialDataForUser with:', { userId: user.id, instanceId });
    const financialDataResponse = await getFinancialDataForUser(user.id, instanceId);
    
    console.log('🔍 CFO Chat API - Raw response from getFinancialDataForUser:', {
      hasResponse: !!financialDataResponse,
      hasFinancialData: !!financialDataResponse?.financial_data,
      responseKeys: financialDataResponse ? Object.keys(financialDataResponse) : 'No response',
      userId: financialDataResponse?.user_id,
      instanceId: financialDataResponse?.instance_id,
      lastUpdated: financialDataResponse?.last_updated
    });
    
    let allFinancialData = financialDataResponse?.financial_data || {};
    
    console.log('🔍 CFO Chat API - Financial data from DB:', Object.keys(allFinancialData).length, 'periods');
    console.log('🔍 CFO Chat API - Available periods:', Object.keys(allFinancialData));
    
    // CRITICAL: Never use demo data in production chatbot - only real Supabase data
    if (Object.keys(allFinancialData).length === 0) {
      console.log('🔍 CFO Chat API - No real data available in Supabase');
      return NextResponse.json(
        {
          success: false,
          error: "No financial data available. Please ensure your NetSuite integration is connected and data is synchronized.",
          code: "NO_FINANCIAL_DATA"
        },
        { status: 404 }
      );
    }
    
    console.log('🔍 CFO Chat API - Using real Supabase data:', Object.keys(allFinancialData).length, 'periods');


    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: "Gemini API key not configured",
        },
        { status: 500 }
      );
    }

    // Get lightweight CFO context to avoid token limits
    console.log('🔍 CFO Chat API - Getting lightweight context...');
    console.log('🔍 CFO Chat API - Passing financial data to context:', {
      dataPeriods: Object.keys(allFinancialData).length,
      periods: Object.keys(allFinancialData),
        totalRecords: Object.values(allFinancialData).reduce((total: number, periodData: any) => {
          return total + (Array.isArray(periodData) ? periodData.length : 0);
        }, 0)
    });
    
    const masterCFOPrompt = await getLightweightCFOContext(user.id, allFinancialData);
    console.log('🔍 CFO Chat API - Context retrieved, length:', masterCFOPrompt.length);
    console.log('🔍 CFO Chat API - Context preview:', masterCFOPrompt.substring(0, 200) + '...');

    // Prepare conversation history for context
    const history: Content[] = conversationHistory
      .map((msg: any) => ({
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

    // Ensure history starts with a user message if it's not empty, to avoid GoogleGenerativeAI Error.
    const firstUserIndex = history.findIndex(m => m.role === 'user');
    const cleanedHistory = firstUserIndex === -1 ? [] : history.slice(firstUserIndex);

    // Make the Gemini API call with enhanced configuration and retry logic
    console.log('🔍 CFO Chat API - Creating Gemini model...');
    const model = genAI.getGenerativeModel({
      model: "models/gemini-2.5-flash",
      tools,
      systemInstruction: masterCFOPrompt,
    });

    console.log('🔍 CFO Chat API - Starting chat...');
    const chat = model.startChat({
      history: cleanedHistory,
      generationConfig: {
        temperature: 0.5,
      }
    });

    console.log('🔍 CFO Chat API - Sending message to Gemini...');
    const result = await chat.sendMessage(message);
    console.log('🔍 CFO Chat API - Got response from Gemini');
    
    const calls = result.response.functionCalls();
    console.log('🔍 CFO Chat API - Function calls:', calls?.length || 0);

    if (calls && calls.length > 0) {
      const functionResponses: Part[] = [];

      for (const call of calls) {
        const { name, args } = call;

        let month = (args as { month?: string }).month;
          let monthKey: string | undefined;

        if (month) {
          const [monthName, year] = month.split("-");
          if (monthName && year) {
            monthKey = `${monthName.toLowerCase()}-${year}`;
          }
          } else {
            // Determine the most recent month from the data if not provided
            const monthKeys = Object.keys(allFinancialData);
            if (monthKeys.length > 0) {
              monthKeys.sort((a, b) => {
                const [aMonth, aYear] = a.split("-");
                const [bMonth, bYear] = b.split("-");
                const dateA = new Date(`${aMonth} 1, ${aYear}`);
                const dateB = new Date(`${bMonth} 1, ${bYear}`);
                return dateB.getTime() - dateA.getTime();
              });
              monthKey = monthKeys[0];
            }
          }

        const monthlyData = allFinancialData[monthKey as string] || [];
        console.log(`🔍 CFO Chat API - Function ${name} called for month:`, monthKey);
        console.log(`🔍 CFO Chat API - Monthly data available:`, {
          monthKey,
          recordCount: monthlyData.length,
          hasData: monthlyData.length > 0
        });

        let toolResult: any;

        if (name === "calculate_income_statement") {
          toolResult = {
            month: monthKey,
            incomeStatement: calculateIncomeStatement(monthlyData),
          };
        } else if (name === "calculate_balance_sheet") {
          toolResult = {
            month: monthKey,
            balanceSheet: calculateBalanceSheet(monthlyData),
          };
        } else if (name === "calculate_cash_flow") {
          const [monthName, yearStr] = (monthKey || "").split("-");
          const currentMonthDate = new Date(`${monthName} 1, ${yearStr}`);

          currentMonthDate.setMonth(currentMonthDate.getMonth() - 1);

          const prevYear = currentMonthDate.getFullYear();
          const prevMonthIndex = currentMonthDate.getMonth();

          const monthNames = [
            "january",
            "february",
            "march",
            "april",
            "may",
            "june",
            "july",
            "august",
            "september",
            "october",
            "november",
            "december",
          ];
          const prevMonthName = monthNames[prevMonthIndex];
          const prevMonthKey = `${prevMonthName}-${prevYear}`;

          const previousMonthlyData = allFinancialData[prevMonthKey];

          if (!previousMonthlyData || previousMonthlyData.length === 0) {
            toolResult = {
              month: monthKey,
              cashFlow: {
                error: `Calculation failed: Data for the previous month (${prevMonthKey}) is not available.`,
              },
            };
          } else {
            toolResult = {
              month: monthKey,
              cashFlow: calculateCashFlow(monthlyData, previousMonthlyData),
            };
          }
        }

        if (toolResult) {
            functionResponses.push({
                functionResponse: {
                    name,
                    response: toolResult
                }
            });
        } 
        // CHART/DASHBOARD FUNCTION CALL HANDLING DISABLED - Simplified chatbot mode
        // else if (name === "generate_chart") {
        //   // Handle chart generation function call
        //   const chartRequest = args as {
        //     chartType: string;
        //     metrics: string[];
        //     timeRange?: string;
        //     chartConfig?: any;
        //     context?: string;
        //   };

        //   const chartResult = {
        //     chartType: chartRequest.chartType,
        //     metrics: chartRequest.metrics || [],
        //     timeRange: chartRequest.timeRange || "last 12 months",
        //     chartConfig: chartRequest.chartConfig || {
        //       chartStyle: "line",
        //       showTrends: true,
        //       showComparisons: false,
        //       customTitle: `Financial ${chartRequest.chartType} Analysis`
        //     },
        //     context: chartRequest.context || `Generated ${chartRequest.chartType} chart${chartRequest.metrics && chartRequest.metrics.length > 0 ? ` with ${chartRequest.metrics.join(', ')} metrics` : ''}`,
        //     chartId: `chart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        //     data: allFinancialData // Include financial data for chart rendering
        //   };

        //   functionResponses.push({
        //     functionResponse: {
        //       name,
        //       response: chartResult
        //     }
        //   });
        // } else if (name === "generate_kpi_dashboard") {
        //   // Handle KPI dashboard generation function call
        //   const dashboardRequest = args as {
        //     kpiGroups: string[];
        //     layout?: string;
        //     timeframe?: string;
        //     focus?: string;
        //   };

        //   const dashboardResult = {
        //     kpiGroups: dashboardRequest.kpiGroups,
        //     layout: dashboardRequest.layout || "grid",
        //     timeframe: dashboardRequest.timeframe || "current period",
        //     focus: dashboardRequest.focus || "comprehensive financial analysis",
        //     dashboardId: `dashboard_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        //     data: allFinancialData // Include financial data for dashboard rendering
        //   };

        //   functionResponses.push({
        //     functionResponse: {
        //       name,
        //       response: dashboardResult
        //     }
        //   });
        // } 
        else if (name === "extract_period_info") {
          // Handle period extraction function call
          const periodRequest = args as {
            viewMode: string;
            month: string;
            year: string;
            endMonth: string;
            activeQuarter: number;
            startMonth: string;
            confidence: string;
          };

          const periodResult = {
            viewMode: periodRequest.viewMode,
            month: periodRequest.month,
            year: periodRequest.year,
            endMonth: periodRequest.endMonth,
            activeQuarter: periodRequest.activeQuarter,
            startMonth: periodRequest.startMonth,
            confidence: periodRequest.confidence,
            extractedAt: new Date().toISOString()
          };

          functionResponses.push({
            functionResponse: {
              name,
              response: periodResult
            }
          });
        } else if (name === "select_chart_components") {
          // Handle component selection function call
          const componentRequest = args as {
            charts: Array<{
              componentId: string;
              priority: 'high' | 'medium' | 'low';
              reasoning: string;
            }>;
            dashboards: Array<{
              componentId: string;
              priority: 'high' | 'medium' | 'low';
              reasoning: string;
            }>;
          };

          // Validate component selection
          const validatedSelection = validateComponentSelection(componentRequest);

          const componentResult = {
            charts: validatedSelection.charts,
            dashboards: validatedSelection.dashboards,
            selectedAt: new Date().toISOString(),
            totalComponents: validatedSelection.charts.length + validatedSelection.dashboards.length
          };

          functionResponses.push({
            functionResponse: {
              name,
              response: componentResult
            }
          });
        }
      }

      if (functionResponses.length > 0) {
        const finalResponse = await chat.sendMessage(functionResponses);
        const responseText = finalResponse.response.text();

        // Extract chart, dashboard, period, and component selection data from function calls
        const chartData = calls
          .filter(call => call.name === "generate_chart" || call.name === "generate_kpi_dashboard" || call.name === "extract_period_info" || call.name === "select_chart_components")
          .map(call => ({
            functionName: call.name,
            args: call.args,
            response: functionResponses.find(fr => fr.functionResponse?.name === call.name)?.functionResponse?.response
          }));

        // 🔍 DEBUG LOGGING - API Function Calls Analysis



        return NextResponse.json({
          success: true,
          response: responseText,
          functionCalls: chartData.length > 0 ? chartData : undefined
        });
      }
    }

    let response = result.response.text() || '';

    // Final check if response is still incomplete
    if (!response || response.trim().length < 50) {
      return NextResponse.json({
        success: false,
        error: "Unable to generate complete response after retries. Please try a simpler question or try again.",
      }, { status: 500 });
    }

    // Prepare comprehensive cache info
    const cacheInfo = comprehensiveCache ? {
      cached: true,
      cacheAge: Date.now() - comprehensiveCache.timestamp,
      dataHash: comprehensiveCache.dataHash,
      userId: comprehensiveCache.userId,
      analysisDepth: 'comprehensive'
    } : {
      cached: false,
      cacheAge: 0,
      dataHash: null,
      userId: user.id,
      analysisDepth: 'basic'
    };



    return NextResponse.json({
      success: true,
      response,
      cacheInfo,
      dataAccess: 'full_supabase_access',
      analysisLevel: 'elite_cfo'
    });

  } catch (error: any) {
    console.error("Error in enhanced CFO chat API:", error);

    // Handle Gemini-specific errors
    if (error?.status === 429 || error?.message?.includes('quota') || error?.message?.includes('rate limit')) {
      return NextResponse.json(
        {
          success: false,
          error: "Rate limit exceeded. Please wait a moment and try again.",
          retryAfter: 60
        },
        { status: 429 }
      );
    }

    // Handle API key errors
    if (error?.status === 401 || error?.message?.includes('API key')) {
      return NextResponse.json(
        {
          success: false,
          error: "Gemini API key is invalid or missing.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}

// REMOVED: Demo data generation function - chatbot should only use real Supabase data
