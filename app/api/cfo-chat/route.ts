import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI, Tool, Part, Content, SchemaType } from "@google/generative-ai";
import { createClient } from "@/utils/supabase/server";
import { calculateIncomeStatement } from "@/lib/income-statement";
import { calculateBalanceSheet } from "@/lib/balance-sheet";
import { calculateCashFlow } from "@/lib/cash-flow";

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

COMPANY: ${userProfile?.company_name || "The Company"}
DATA COVERAGE: ${dataOverview} months of financial data
AVAILABLE MONTHS: ${Object.keys(allFinancialData).join(', ')}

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

    const allFinancialData = financialData?.financial_data || {};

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
        }
      }

      if (functionResponses.length > 0) {
        const finalResponse = await chat.sendMessage(functionResponses);
        const responseText = finalResponse.response.text();
        return NextResponse.json({ success: true, response: responseText });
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
