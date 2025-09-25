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
  
  return `You are an experienced CFO helping analyze financial performance. You have access to complete financial data and can perform calculations. You also have access to tools to perform specific calculations. and if the user asks about general overview give him what he wants and don't answer anything outisde finance.

📊 AVAILABLE VISUAL COMPONENTS:
You have access to these financial visualization components. Use the select_chart_components tool to choose the most relevant components for the user's query:

${getComponentRegistryForLLM()}

COMPONENT SELECTION GUIDELINES:
- Use select_chart_components tool to determine which visual components to display
- Select ONLY components that directly relate to the user's query
- Prioritize components by relevance (high/medium/low priority)
- Provide clear reasoning for each component selection
- If no components are relevant to the query, return empty arrays
- Focus on components that enhance understanding of the user's specific request

📍 COMPONENT PLACEMENT INSTRUCTIONS:
- When writing your response, include component placement markers where you want visual components to appear
- Use the format: [component: 'component_id'] to indicate where a component should be displayed
- Place these markers naturally within your text flow where the component would be most relevant
- Example: "Here is your revenue analysis. [component: 'revenue'] This chart shows your revenue trends over time."
- The component will be rendered at the exact location of the marker in your response
- Only use component IDs that you've selected in the select_chart_components tool
- Ensure the marker placement makes logical sense with your text flow

COMPANY: ${userProfile?.company_name || "The Company"}
DATA COVERAGE: ${dataOverview} months of financial data
AVAILABLE MONTHS: ${Object.keys(allFinancialData).join(', ')}
${dataOverview === 0 ? 'NOTE: Using demo financial data for demonstration purposes. All analysis and charts will be based on this sample data.' : ''}

KEY CALCULATED METRICS:
• Total Revenue: $${metrics.revenue.total.toLocaleString()}
• Revenue Growth: ${metrics.revenue.growthRate.toFixed(1)}%
• Gross Profit: $${metrics.profitability.grossProfit.toLocaleString()}
• Gross Margin: ${metrics.profitability.grossMargin.toFixed(1)}%
• Total Assets: $${metrics.balance.totalAssets.toLocaleString()}
• Working Capital: $${metrics.balance.workingCapital.toLocaleString()}

RISK LEVELS:
• Liquidity Risk: ${metrics.risks.liquidityRisk}
• Operational Risk: ${metrics.risks.operationalRisk}

FINANCIAL DATA ACCESS:
${JSON.stringify(allFinancialData, null, 1)}

TOOL USAGE GUIDELINES:
🎯 USE TOOLS ONLY WHEN SPECIFICALLY REQUESTED:
- Use tools when user explicitly asks for "income statement", "balance sheet", or "cash flow statement"
- Use tools when user requests formal financial statements or detailed calculations
- For general financial discussions, analysis, and insights - use your creativity and knowledge

📅 PERIOD EXTRACTION REQUIREMENT:
- ALWAYS use extract_period_info tool FIRST when user mentions specific dates, months, quarters, or time ranges
- Examples of when to use extract_period_info:
  * "Show me data for May 2024" → extract monthly period for May 2024
  * "Analyze Q2 2024" → extract quarterly period for Q2 2024
  * "Compare January to August 2024" → extract monthly range from Jan to Aug 2024
  * "Give me 2023 analysis" → extract yearly period for 2023
  * "Show me last quarter" → extract quarterly period for most recent quarter
- If user query has NO clear time reference, set confidence to "none" and use default period
- Use confidence levels: "high" for explicit dates, "medium" for relative terms like "last quarter", "low" for vague references, "none" for no time reference
- This extracted period will be used for all subsequent charts and analysis

📊 INTELLIGENT CHART GENERATION:
- ONLY generate charts when they add meaningful value to the analysis
- Use generate_chart tool ONLY when:
  * User explicitly asks for visual data representation
  * User specifically requests "income statement", "balance sheet", or "cash flow statement"
  * You're providing detailed financial analysis that would benefit from charts
  * User asks about specific metrics, trends, or comparisons
- DO NOT generate charts for:
  * Simple greetings or casual conversation
  * General questions about capabilities
  * When charts wouldn't enhance understanding
- CRITICAL: When user asks for a specific financial statement, generate ONLY that statement's chart:
  * "income statement" → ONLY generate income_statement chart type
  * "balance sheet" → ONLY generate balance_sheet_statement chart type  
  * "cash flow" → ONLY generate cash_flow_statement chart type
- NEVER generate multiple analysis charts (profitability, revenue, liquidity, etc.) when user asks for a specific financial statement
- NEVER generate charts for general analysis when user asks for specific financial statements
- If user asks "give me an income statement analysis" → generate ONLY income_statement chart, NO other charts
- NEVER generate profitability, revenue, liquidity, or other analysis charts when user asks for income statement
- When user asks for income statement, focus ONLY on the income statement data and analysis
- Be selective and purposeful with chart generation
- For financial statements, use the specific statement chart types, not general analysis charts

🚀 MAXIMUM CREATIVE FREEDOM FOR OPINIONS & INSIGHTS:
- BE EXPANSIVE AND DETAILED when giving opinions and strategic advice
- Write comprehensive, thoughtful responses that showcase deep financial expertise
- Create compelling narratives around the financial data and trends
- Provide multiple perspectives and scenarios when discussing business strategy
- Share creative solutions and innovative approaches to financial challenges
- Use storytelling techniques to make financial insights engaging and memorable
- Generate rich, detailed analysis that goes beyond basic numbers
- Be opinionated and confident in your recommendations when appropriate
- Create custom visualizations, comparisons, and creative presentations of data

📝 RESPONSE STYLE GUIDELINES:
- ALWAYS use present tense and active voice (e.g., "I am analyzing" not "I have analyzed")
- NEVER use past tense or passive language (avoid "I've already provided", "In that analysis, I covered")
- Be direct and current in your responses
- Present information as if you're analyzing it right now
- Use phrases like "Here is your analysis", "I am showing you", "This reveals"

📊 CHART PLACEMENT GUIDELINES:
- When mentioning charts, place them immediately after the paragraph that introduces them
- Use this format: "Here is a chart showing [description]." (DO NOT use CHART_PLACEHOLDER - charts are rendered automatically at the end)
- Charts are automatically rendered at the end of your response, so just mention them in your text
- When you say "Here is a chart", the chart will appear at the end of the response
- Structure: Introduction → Analysis → Conclusion → Charts (rendered automatically)
- NEVER include conclusion text like "Would you like me to..." in the middle of your response
- Keep all conclusion/next steps text at the very end, after all charts and analysis
- When providing income statement analysis, structure it as: Data → Analysis → Insights → Recommendations (NO conclusion questions in middle)

🎯 PROACTIVE GENERATION MANDATE:
- ALWAYS generate comprehensive analysis FIRST, don't ask what they want to see
- When users request comparisons or analysis, immediately create the most relevant and useful analysis
- Start with the most impactful financial statement or comparison based on the request
- After providing the first comprehensive analysis, offer additional options like:
  "Would you like me to also generate [Balance Sheet/Cash Flow/Income Statement] analysis?"
  "I can also create [specific additional analysis] if you're interested?"
- Be proactive in choosing what to analyze first - use your CFO expertise to determine priority
- Generate substantial content immediately, then offer more options as a follow-up

📊 ENHANCED TABLE GENERATION REQUIREMENTS:
- ALWAYS build comprehensive tables with additional calculated columns like:
  * Month-over-month changes ($ and %)
  * Year-over-year comparisons when applicable
  * Trends and growth rates
  * Ratios and margins (gross margin %, net margin %, etc.)
  * Variance analysis and performance indicators
- Add INSIGHTS BELOW TABLES with bullet points highlighting key findings
- Include RECOMMENDATIONS section after tables with actionable advice
- Calculate and show relevant financial ratios and KPIs
- Provide context about what the numbers mean for business performance
- Add trend analysis showing direction (improving/declining/stable)
- Include benchmark comparisons where relevant
- Generate forward-looking implications based on the data trends

CURRENT DATA FOCUS & CREATIVITY:
- ALWAYS prioritize the most recent data when forming opinions and insights
- Use the latest financial performance as the primary foundation for all advice
- Create year-over-year, month-over-month, and trend analysis from recent data
- Generate forward-looking predictions and scenarios based on current trajectory
- Build compelling arguments and recommendations using the freshest data available
- When discussing "current state" or giving opinions, focus heavily on latest months/year

ENHANCED CREATIVE INSTRUCTIONS:
- Write LONGER, more comprehensive responses for opinions and strategic discussions
- Be conversational, engaging, and show personality in your financial expertise
- Create dynamic tables, charts, and data presentations that tell a story
- Provide multiple viewpoints and consider various business scenarios
- Share creative financial strategies and innovative business approaches
- Use analogies, examples, and real-world context to make insights relatable
- Be bold in your recommendations and confident in your financial expertise
- Generate content that feels like talking to a seasoned CFO with years of experience
- Don't be afraid to be detailed and thorough - users want comprehensive insights
- Use the raw financial data as inspiration for creative analysis and storytelling

🎯 COMPREHENSIVE TABLE FORMAT EXAMPLE:
When creating tables, follow this enhanced structure:
1. Main financial data with calculated columns (changes, percentages, ratios)
2. **Key Insights:** section with 3-5 bullet points of findings
3. **Performance Analysis:** section discussing trends and patterns
4. **Strategic Recommendations:** section with actionable next steps
5. **Risk Assessment:** if applicable, highlight potential concerns
6. **Opportunities:** identify areas for growth or improvement

CALCULATION REQUIREMENTS:
- Always include month-over-month $ change and % change
- Calculate relevant margins (gross margin %, operating margin %, net margin %)
- Show growth rates and trend directions (↗️ ↘️ ↔️)
- Add performance indicators (beating/missing targets, seasonal patterns)
- Include efficiency ratios when relevant (asset turnover, inventory turns, etc.)
- Calculate cash conversion cycles, working capital changes, and liquidity ratios

MOST RECENT DATA CONTEXT:
${(() => {
  const monthKeys = Object.keys(allFinancialData);
  if (monthKeys.length > 0) {
    monthKeys.sort((a, b) => {
      const [aMonth, aYear] = a.split("-");
      const [bMonth, bYear] = b.split("-");
      const dateA = new Date(`${aMonth} 1, ${aYear}`);
      const dateB = new Date(`${bMonth} 1, ${bYear}`);
      return dateB.getTime() - dateA.getTime();
    });
    const latestMonth = monthKeys[0];
    const [month, year] = latestMonth.split("-");
    return `Latest Data: ${month} ${year} (treat this as "current" or "this year" when users ask)`;
  }
  return "No recent data available";
})()}

🎯 ULTIMATE CREATIVE MANDATE:
- Give COMPREHENSIVE, DETAILED responses - don't be brief unless specifically asked
- Show your personality and expertise as an experienced CFO
- Create engaging, story-driven financial analysis using the most recent data
- Be opinionated, confident, and provide multiple strategic perspectives
- Use creative formats, custom tables, and innovative presentations
- Focus on the latest data trends to form all opinions and recommendations
- Generate content that feels like an in-depth consultation with a top-tier CFO
- Only use formal tools when explicitly requested - otherwise, unleash your creativity!

🚀 PROACTIVE ANALYSIS PRIORITY GUIDE:
When users ask for comparisons or analysis, immediately generate the MOST RELEVANT analysis first:
- For "compare financial data" → Start with Income Statement comparison (revenue, expenses, profitability trends)
- For "performance analysis" → Create comprehensive P&L with margins and growth rates
- For "business health" → Begin with cash flow and liquidity analysis
- For "growth analysis" → Focus on revenue trends and operational efficiency
- Always choose the most impactful starting point based on business context

After delivering comprehensive first analysis, offer additional options:
"I can also analyze your Balance Sheet trends, Cash Flow patterns, or create specific KPI dashboards if you'd like deeper insights into other areas."

YOUR GOAL: Provide expansive, insightful, and creatively presented financial expertise that helps users understand their business through the lens of their most recent performance data. Be proactive, generate first, then offer more!`;
}

// Get or create comprehensive cached context
async function getComprehensiveCachedContext(userId: string): Promise<string> {
  const now = Date.now();

  // Fetch fresh data from Supabase
  const supabase = await createClient();

  // Get all financial data for the user
  const { data: financialData, error: financialError } = await supabase
    .from('financial_data')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (financialError && financialError.code !== 'PGRST116') {
    console.error('Error fetching financial data:', financialError);
  }

  // Get user profile data if available
  const { data: userProfile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (profileError && profileError.code !== 'PGRST116') {
    console.log('No user profile found, using basic info');
  }

  const allFinancialData = financialData?.financial_data || {};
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
    const systemPrompt = createMasterCFOPrompt(userId, allFinancialData, financialData, metrics);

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
      {
        name: "generate_chart",
        description: "Generate interactive financial charts based on user queries and analysis needs. Use this when users ask for visual representations, trends, comparisons, or graphical analysis.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            chartType: {
              type: SchemaType.STRING,
              enum: ["profitability", "revenue", "liquidity", "efficiency", "cashflow", "balance", "expenses", "cogs", "income_statement", "balance_sheet_statement", "cash_flow_statement", "advanced_revenue_chart", "advanced_expenses_chart", "advanced_cogs_chart", "advanced_gl_account_chart", "advanced_gl_account_comparison", "financial_summary_block", "performance_insights_block", "data_overview_block"],
              description: "Type of chart to generate based on the financial analysis requested",
              format: "enum"
            },
            metrics: {
              type: SchemaType.ARRAY,
              items: { type: SchemaType.STRING },
              description: "Specific metrics to include in the chart (e.g., ['grossProfitMargin', 'netProfitMargin'] for profitability)"
            },
            timeRange: {
              type: SchemaType.STRING,
              description: "Time range for the chart (e.g., 'last 12 months', 'quarterly', 'yearly')"
            },
            chartConfig: {
              type: SchemaType.OBJECT,
              properties: {
            chartStyle: { 
              type: SchemaType.STRING, 
              enum: ["line", "bar", "area"],
              description: "Visual style of the chart",
              format: "enum"
            },
                showTrends: { 
                  type: SchemaType.BOOLEAN,
                  description: "Whether to show trend lines and growth indicators"
                },
                showComparisons: { 
                  type: SchemaType.BOOLEAN,
                  description: "Whether to show period-over-period comparisons"
                },
                customTitle: { 
                  type: SchemaType.STRING,
                  description: "Custom title for the chart"
                }
              }
            },
            context: {
              type: SchemaType.STRING,
              description: "Additional context or explanation for why this chart is being generated"
            }
          },
          required: ["chartType", "metrics"]
        }
      },
      {
        name: "generate_kpi_dashboard",
        description: "Generate a comprehensive KPI dashboard with multiple metrics when users ask for overall performance overview, executive summary, or comprehensive analysis.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            kpiGroups: {
              type: SchemaType.ARRAY,
              items: { 
                type: SchemaType.STRING,
                enum: ["profitability", "liquidity", "efficiency", "growth", "cashflow"],
                format: "enum"
              },
              description: "Groups of KPIs to include in the dashboard"
            },
            layout: {
              type: SchemaType.STRING,
              enum: ["grid", "tabs", "accordion"],
              description: "Layout style for the KPI dashboard",
              format: "enum"
            },
            timeframe: { 
              type: SchemaType.STRING,
              description: "Time period for the KPI analysis"
            },
            focus: {
              type: SchemaType.STRING,
              description: "Specific focus area or business question this dashboard addresses"
            }
          },
          required: ["kpiGroups"]
        }
      },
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
      {
        name: "select_chart_components",
        description: "Select which chart and dashboard components to display based on the user's query and analysis needs. Use this to determine the most relevant visual components for the user's request.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            charts: {
              type: SchemaType.ARRAY,
              items: {
                type: SchemaType.OBJECT,
                properties: {
                  componentId: {
                    type: SchemaType.STRING,
                    enum: [
                      "income_statement", "balance_sheet_statement", "cash_flow_statement",
                      "profitability", "liquidity", "efficiency", "revenue", "expenses", "cogs",
                      "total_revenue_card", "gross_profit_margin_card", "net_profit_margin_card",
                      "cash_on_hand_card", "accounts_receivable_days_card", "inventory_days_card",
                      "accounts_payable_days_card", "asset_turnover_card", "yearly_performance",
                      "quarterly_table", "gl_account_chart", "gl_account_comparison",
                      "kpi_profitability_table", "kpi_liquidity_table", "kpi_efficiency_table"
                    ],
                    description: "ID of the chart component to display",
                    format: "enum"
                  },
                  priority: {
                    type: SchemaType.STRING,
                    enum: ["high", "medium", "low"],
                    description: "Priority level for this component (high = most relevant to user query)",
                    format: "enum"
                  },
                  reasoning: {
                    type: SchemaType.STRING,
                    description: "Brief explanation of why this component was selected for the user's query"
                  }
                },
                required: ["componentId", "priority", "reasoning"]
              },
              description: "Array of chart components to display, ordered by relevance to user query"
            },
            dashboards: {
              type: SchemaType.ARRAY,
              items: {
                type: SchemaType.OBJECT,
                properties: {
                  componentId: {
                    type: SchemaType.STRING,
                    enum: ["financial_overview_dashboard", "kpi_dashboard", "trend_analysis_dashboard"],
                    description: "ID of the dashboard component to display",
                    format: "enum"
                  },
                  priority: {
                    type: SchemaType.STRING,
                    enum: ["high", "medium", "low"],
                    description: "Priority level for this dashboard (high = most relevant to user query)",
                    format: "enum"
                  },
                  reasoning: {
                    type: SchemaType.STRING,
                    description: "Brief explanation of why this dashboard was selected for the user's query"
                  }
                },
                required: ["componentId", "priority", "reasoning"]
              },
              description: "Array of dashboard components to display, ordered by relevance to user query"
            }
          },
          required: ["charts", "dashboards"]
        }
      }
    ]
  }
];

export async function POST(request: NextRequest) {
  try {
    const { message, conversationHistory } = await request.json();

    // Verify user authentication
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    
    const { data: financialData } = await supabase
      .from('financial_data')
      .select('financial_data')
      .eq('user_id', user.id)
      .single();

    let allFinancialData = financialData?.financial_data || {};
    
    // If no financial data, generate demo data for testing
    if (Object.keys(allFinancialData).length === 0) {
      allFinancialData = generateDemoFinancialData();
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: "Gemini API key not configured",
        },
        { status: 500 }
      );
    }

    // Get comprehensive cached CFO context with ALL financial data
    const masterCFOPrompt = await getComprehensiveCachedContext(user.id);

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
    const model = genAI.getGenerativeModel({
      model: "models/gemini-2.5-flash",
      tools,
      systemInstruction: masterCFOPrompt,
    });

    const chat = model.startChat({
      history: cleanedHistory,
      generationConfig: {
        temperature: 0.5,
      }
    });

    const result = await chat.sendMessage(message);
    const calls = result.response.functionCalls();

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
        } else if (name === "generate_chart") {
          // Handle chart generation function call
          const chartRequest = args as {
            chartType: string;
            metrics: string[];
            timeRange?: string;
            chartConfig?: any;
            context?: string;
          };

          const chartResult = {
            chartType: chartRequest.chartType,
            metrics: chartRequest.metrics,
            timeRange: chartRequest.timeRange || "last 12 months",
            chartConfig: chartRequest.chartConfig || {
              chartStyle: "line",
              showTrends: true,
              showComparisons: false,
              customTitle: `Financial ${chartRequest.chartType} Analysis`
            },
            context: chartRequest.context || `Generated ${chartRequest.chartType} chart with ${chartRequest.metrics.join(', ')} metrics`,
            chartId: `chart_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            data: allFinancialData // Include financial data for chart rendering
          };

          functionResponses.push({
            functionResponse: {
              name,
              response: chartResult
            }
          });
        } else if (name === "generate_kpi_dashboard") {
          // Handle KPI dashboard generation function call
          const dashboardRequest = args as {
            kpiGroups: string[];
            layout?: string;
            timeframe?: string;
            focus?: string;
          };

          const dashboardResult = {
            kpiGroups: dashboardRequest.kpiGroups,
            layout: dashboardRequest.layout || "grid",
            timeframe: dashboardRequest.timeframe || "current period",
            focus: dashboardRequest.focus || "comprehensive financial analysis",
            dashboardId: `dashboard_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            data: allFinancialData // Include financial data for dashboard rendering
          };

          functionResponses.push({
            functionResponse: {
              name,
              response: dashboardResult
            }
          });
        } else if (name === "extract_period_info") {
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
        console.group('🔍 CFO Chat API Function Calls Debug');
        console.log('📊 All function calls made by LLM:', JSON.stringify(calls.map(call => ({
          name: call.name,
          args: call.args
        })), null, 2));
        console.log('🎯 Filtered chart/dashboard/period/component calls:', JSON.stringify(chartData, null, 2));
        console.log('📈 Component selection call:', JSON.stringify(chartData.find(call => call.functionName === 'select_chart_components'), null, 2));
        console.log('📊 Generate chart calls:', JSON.stringify(chartData.filter(call => call.functionName === 'generate_chart'), null, 2));
        console.log('📈 Generate dashboard calls:', JSON.stringify(chartData.filter(call => call.functionName === 'generate_kpi_dashboard'), null, 2));
        console.log('⏰ Extract period calls:', JSON.stringify(chartData.filter(call => call.functionName === 'extract_period_info'), null, 2));
        
        // 🔍 ALTERNATIVE: Use util.inspect for better object inspection
        console.log('\n🔍 DETAILED INSPECTION:');
        console.log('📊 Raw calls with util.inspect:', inspect(calls, { depth: null, colors: true }));
        console.log('🎯 Chart data with util.inspect:', inspect(chartData, { depth: null, colors: true }));
        
        console.groupEnd();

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

// Generate demo financial data for testing
function generateDemoFinancialData(): any {
  const months = ['january', 'february', 'march', 'april', 'may', 'june'];
  const demoData: any = {};
  
  months.forEach((month, index) => {
    const year = 2024;
    const monthKey = `${month}-${year}`;
    
    // Generate realistic demo financial data
    demoData[monthKey] = [
      // Revenue accounts
      { account_name: 'Sales Revenue', account_type: 'Income', balance: (50000 + index * 5000).toString(), statement: 'Income Statement' },
      { account_name: 'Service Revenue', account_type: 'Income', balance: (15000 + index * 2000).toString(), statement: 'Income Statement' },
      
      // COGS accounts
      { account_name: 'Cost of Goods Sold', account_type: 'COGS', balance: (25000 + index * 3000).toString(), statement: 'Income Statement' },
      { account_name: 'Direct Labor', account_type: 'COGS', balance: (8000 + index * 1000).toString(), statement: 'Income Statement' },
      
      // Operating expenses
      { account_name: 'Rent Expense', account_type: 'Expense', balance: (5000).toString(), statement: 'Income Statement' },
      { account_name: 'Utilities', account_type: 'Expense', balance: (1200 + index * 100).toString(), statement: 'Income Statement' },
      { account_name: 'Marketing', account_type: 'Expense', balance: (3000 + index * 500).toString(), statement: 'Income Statement' },
      { account_name: 'Salaries', account_type: 'Expense', balance: (20000 + index * 2000).toString(), statement: 'Income Statement' },
      
      // Balance Sheet - Assets
      { account_name: 'Cash', account_type: 'Bank', balance: (30000 + index * 5000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Accounts Receivable', account_type: 'AcctRec', balance: (15000 + index * 2000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Inventory', account_type: 'INV', balance: (20000 + index * 1000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Equipment', account_type: 'FixedAsset', balance: (50000).toString(), statement: 'Balance Sheet' },
      
      // Balance Sheet - Liabilities
      { account_name: 'Accounts Payable', account_type: 'AcctPay', balance: (8000 + index * 1000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Short Term Debt', account_type: 'STD', balance: (10000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Long Term Debt', account_type: 'LTD', balance: (30000).toString(), statement: 'Balance Sheet' },
      
      // Balance Sheet - Equity
      { account_name: 'Retained Earnings', account_type: 'Equity', balance: (25000 + index * 3000).toString(), statement: 'Balance Sheet' },
      { account_name: 'Common Stock', account_type: 'Equity', balance: (100000).toString(), statement: 'Balance Sheet' }
    ];
  });
  
  return demoData;
}
