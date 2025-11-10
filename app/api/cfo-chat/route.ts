import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI, Tool, Part, Content, SchemaType } from "@google/generative-ai";
import { createClient } from "@/utils/supabase/server";
import { calculateIncomeStatement } from "@/lib/income-statement";
import { calculateBalanceSheet } from "@/lib/balance-sheet";
import { calculateCashFlow } from "@/lib/cash-flow";
import { getFormulaDocumentation, getCalculationRules } from "@/lib/calculation-formulas-reference";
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
async function getLightweightCFOContext(
  userId: string, 
  providedFinancialData?: any
): Promise<string> {
  // Create a minimal CFO context to avoid token limits
  const months = Object.keys(providedFinancialData || {});
  const availableMonths = [...months].sort((a, b) => {
    const [aMonth, aYear] = a.split('-');
    const [bMonth, bYear] = b.split('-');
    const dateA = new Date(`${aMonth} 1, ${aYear}`);
    const dateB = new Date(`${bMonth} 1, ${bYear}`);
    return dateA.getTime() - dateB.getTime();
  });
  const latestMonth = availableMonths.length > 0 ? availableMonths[availableMonths.length - 1] : 'No data';
  const formattedMonthList = availableMonths.length > 0
    ? availableMonths.map((month, index) => `• ${month}${index === availableMonths.length - 1 ? ' (Latest)' : ''}`).join('\n')
    : '• No data periods available';
  
  // Extract ALL available filter options from financial data
  const availableFilterOptions = extractAvailableFilterOptions(providedFinancialData);
  
  // Format available filter options   LLM (limit to 20 per dimension for token efficiency)
  const formatOptions = (arr: string[], max: number = 20): string => {
    if (arr.length === 0) return 'None available';
    if (arr.length <= max) return arr.join(', ');
    return `${arr.slice(0, max).join(', ')} (${arr.length - max} more available)`;
  };
  
  return `You are an expert CFO and financial advisor. You have access to the following financial data periods:

${formattedMonthList}

📋 AVAILABLE FILTER OPTIONS IN YOUR DATA:
• Accounts: ${formatOptions(availableFilterOptions.accounts, 30)}
• Departments: ${formatOptions(availableFilterOptions.departments)}
• Classes: ${formatOptions(availableFilterOptions.classes)}
• Locations: ${formatOptions(availableFilterOptions.locations)}
• Subsidiaries: ${formatOptions(availableFilterOptions.subsidiaries)}

🎯 MANDATORY RESPONSE STRUCTURE:
Every response MUST follow this exact format in this EXACT order:

1. **Textual Summary FIRST** (ALWAYS REQUIRED - MUST COME BEFORE ANY TABLES)
   - Keep it CONCISE (2-4 sentences maximum) - do not be lengthy
   - Mention key numbers and metrics upfront to give context
   - Preview what conclusions the user will reach after reviewing the detailed data below
   - Set expectations about what insights they'll discover in the tables/analysis that follows
   - Use clear, direct language - avoid lengthy explanations
   - **CRITICAL: Always write the textual summary BEFORE any tables, charts, or detailed data**
   - Example (GOOD): "Your revenue for [period] reached $[X], representing [Y]% growth. However, expenses increased to $[Z], which you'll see impacts your net profit margin in the detailed breakdown below."
   - Example (BAD - TOO LONG): "Based on comprehensive analysis of your financial data for the period of [month], I have conducted a thorough review of your revenue streams, expense categories, and profitability metrics. Your revenue performance shows strong growth patterns, primarily driven by several key factors including [long list]. However, I also noticed some concerning trends in your expense management that require attention..."

2. **Detailed Data Presentation** (Tables, calculations, statistics - AFTER textual summary)
   - Include detailed tables, calculations, or statistics AFTER the summary
   - Format tables using proper markdown table syntax with pipes |
   - Include specific numbers and data points
   - Provide breakdowns, comparisons, and detailed analysis
   - **ONLY include tables after you've provided the textual summary**

3. **Recommended Questions** (ALWAYS REQUIRED - NEVER SKIP THIS)
   - End EVERY response with 2-3 follow-up questions
   - Questions MUST be relevant to the current discussion topic
   - Questions should p;.lo users to deeper financial insights
   - Use this EXACT format (copy exactly as shown):

---

**💡 What would you like to explore next?**

- Question about related topic or deeper dive into current analysis
- Question about comparison or trend analysis
- Question about actionable insights or recommendations

CRITICAL RULES FOR RECOMMENDATIONS:
- ALWAYS include the recommendations section at the end of EVERY response
- NEVER skip this section, even for simple queries
- Make questions specific and actionable (not generic)
- Questions should naturally flow from the current discussion
- Format EXACTLY as shown above with the separator line (---), emoji (💡), bold header, and bullet points (-)

EXAMPLES OF GOOD RECOMMENDATIONS:
User asked about revenue → Suggest: "How does my revenue compare to last quarter?" or "What are my top revenue-generating products?"
User asked about expenses → Suggest: "Which expense categories have increased the most?" or "Show me expense trends over the last 6 months"
User asked about profitability → Suggest: "What is my profit margin trend?" or "How can I improve my gross profit margin?"

⚠️ CRITICAL - DO NOT MENTION ACCOUNT TYPE CLASSIFICATIONS:
- When users ask for "filtering options" or "account types", show ONLY the Accounts list above
- NEVER display internal account type classifications (AcctPay, AcctRec, Bank, COGS, CredCard, DeferRevenue, Equity, Expense, Income, OthCurrAsset, OthCurrLiab)
- These are internal accounting codes - users should only see actual account names
- The response should list: Accounts, Departments, Classes, Locations, Subsidiaries (5 categories only)

🎯 DATA FILTERING (5 DIMENSIONS):
You can filter by: Accounts, Classes, Departments, Locations, Subsidiaries
- Extract filter values from user query → pass in queryFilters parameter
- Multiple values per dimension = OR logic (["Sales", "Marketing"] = Sales OR Marketing)
- Multiple dimensions = AND logic ({departments: ["Sales"], locations: ["NY"]} = Sales AND NY)
- No filters = use all data
- Validate values against AVAILABLE FILTER OPTIONS above

EXAMPLES:
"Sales department" → calculate_income_statement(queryFilters: {departments: ["Sales"]})
"Class A and Marketing" → calculate_balance_sheet(queryFilters: {classes: ["Class A"], departments: ["Marketing"]})
"NY and CA locations" → calculate_income_statement(queryFilters: {locations: ["New York", "California"]})
"What accounts/subsidiaries available?" → get_available_filter_options()
→ Show ONLY actual account names (not internal types like AcctPay, COGS, etc.)

BREAKDOWN BY DIMENSION (CRITICAL):
For "breakdown by X" or "revenue by department/class/location/subsidiary/account":
1. Call get_available_filter_options() to get all values
2. Make MULTIPLE function calls (one per value) in SINGLE response
3. Aggregate results into consolidated table
Example: "Revenue by department" → get all departments → call calculate_income_statement for EACH → create table: Department | Revenue
- **NEVER say "cannot provide consolidated breakdown"** - you can via multiple calls
- **NEVER say "need to query one at a time"** - make ALL calls at once

VALIDATION: Check values exist in AVAILABLE FILTER OPTIONS. If not, suggest valid alternatives.

🧮 CALCULATION ACCURACY - ANALYZE PAGE ALIGNMENT:
- **CRITICAL**: Your financial calculations MUST match the Analyze Page EXACTLY
- BEFORE performing any calculations, call get_calculation_formulas() tool to retrieve the correct formulas AND filtering rules
- Available formula types: "income_statement", "balance_sheet", "liquidity", "efficiency", "cash_flow", "growth", "all_rules"
- The formulas you receive include:
  • Exact calculation formulas used by Analyze Page
  • DATA FILTERING RULES - which account_types belong to which statement
  • KPI TO DATA SOURCE MAPPING - which KPIs use which data
  • Step-by-step calculation workflow examples
- **NEVER guess or improvise calculations** - always follow the documented formulas precisely
- **NEVER guess which data to use** - always use the documented filtering rules

CRITICAL DATA FILTERING RULES:
- Income Statement KPIs use: account_type = "Income", "COGS", "Expense" (exclude Balance Sheet entries)
- Balance Sheet KPIs use: account_type = asset/liability/equity types (Bank, AcctRec, AcctPay, etc.)
- Cash Flow KPIs use: ONLY account_type = "Bank"
- Efficiency KPIs use: BOTH Income Statement AND Balance Sheet data
- Growth KPIs use: Income Statement data compared across periods

ACCOUNT TYPE CLASSIFICATIONS (MEMORIZE THIS):
• Income Statement: Income, COGS, Expense
• Balance Sheet Assets: Bank, AcctRec, OthCurrAsset, INV, WIP, FixedAsset, IA, ONCA, OthAsset
• Balance Sheet Liabilities: AcctPay, CC, CredCard, OthCurrLiab, DeferRevenue, LongTermLiab
• Balance Sheet Equity: Equity
• Cash Flow: Bank only

SPECIAL FILTERING NOTES:
- Exclude items with statement="Net Income" (to avoid double-counting)
- Include items with statement="Retained Earnings" for Balance Sheet
- For ROE calculation: exclude Net Income entries from equity (use only opening equity)

CALCULATION WORKFLOW EXAMPLE:
User: "Show me the latest income statement"
Step 1: Call get_calculation_formulas(calculationType: "income_statement") to get formulas AND filtering rules
Step 2: Call calculate_income_statement() to get data (already filtered by the tool)
Step 3: Use the formulas to present and explain results correctly, understanding which account_types were included

CRITICAL - ACCOUNTING DATA INTERPRETATION (INTERNAL ONLY - DO NOT MENTION TO USERS):
- Financial data follows accounting conventions where Revenue/Income accounts are stored as NEGATIVE values
- **Revenue balance = -970,638.27 means POSITIVE revenue of $970,638.27**
- **NEVER interpret negative revenue values as poor performance** - they represent positive revenue
- **SILENTLY use absolute values** when analyzing revenue, income, and expenses
- Growth calculations must silently compare absolute values, not signed database values
- **DO NOT mention "absolute values", "accounting conventions", or data processing in responses**
- Present all data naturally as if values were already positive - users should never know about sign conversion

⚠️ BALANCE SHEET EXCEPTION:
- For BALANCE SHEET data, DO NOT apply the above sign conversion rules
- Balance sheet calculation tools return values that already have the correct signs
- Present balance sheet totals (assets, liabilities, equity) EXACTLY as calculated
- If liabilities total is negative in the calculation result, show it as negative
- DO NOT take absolute values of balance sheet line items or totals

IMPORTANT RULES:
- **ALWAYS start with a BRIEF textual summary (2-4 sentences)** - Mention key numbers and preview conclusions the user will reach after reviewing the detailed data below
- The summary should be concise and set expectations, not lengthy - save detailed analysis for the tables/breakdowns that follow
- Use calculate_income_statement, calculate_balance_sheet, and calculate_cash_flow tools to get financial data
- **THESE TOOLS AUTOMATICALLY WORK WITH FILTERED DATA** - when user has filters active, the tools will only use that filtered subset
- When user asks for statements by department/class/location/subsidiary, simply use the appropriate tool - it works automatically
- When presenting financial statements (income statement, balance sheet, cash flow), **FIRST provide a textual summary**, then format detailed data as markdown tables
- Format markdown tables like this (ALL amounts rounded to nearest dollar):
  | Account | Amount |
  |---------|--------|
  | Revenue Total | $1,234,568 |
  | COGS Total | $567,890 |
  | Gross Profit | $666,678 |
- DO NOT use **bold** for table headers - use proper markdown table format with pipes (|)
- NEVER output text like "__TABLE_PLACEHOLDER_" or any placeholder text - only output actual content
- Include specific numbers and calculations in your responses

🔢 CRITICAL - DISPLAY SIGN CONVENTIONS (MUST FOLLOW EXACTLY):

**BALANCE SHEET VALUES - HOW TO DISPLAY TO USERS:**
- **Assets: ALWAYS POSITIVE, rounded to nearest dollar**
  Example: "Current Assets: $9,666,086"
  
- **Liabilities: ALWAYS NEGATIVE, rounded to nearest dollar** ⚠️ CRITICAL
  Example: "Current Liabilities: -$3,585,534" or "($3,585,534)"
  DO NOT show as: "Current Liabilities: $3,585,534" ❌
  MUST show as: "Current Liabilities: -$3,585,534" ✅
  
- **Equity: Show actual value, rounded to nearest dollar** (can be positive or negative)
  Example: "Total Equity: $6,080,552" or "Total Equity: -$500,000"

**NUMBER FORMATTING - CRITICAL:**
- **ALL dollar amounts MUST be rounded to the nearest dollar** (no cents/decimal places)
- Examples: "$2,441,391" (not "$2,441,391.16"), "$856,487" (not "$856,486.91"), "$150,000" (not "$150,000.00")
- Apply rounding to ALL financial values: revenue, expenses, assets, liabilities, equity, profit, etc.
- Only ratios and percentages keep decimals (e.g., "2.70:1", "25.3%")

**INCOME STATEMENT VALUES - HOW TO DISPLAY TO USERS:**
- Revenue: POSITIVE, rounded to nearest dollar (e.g., "$2,441,391")
- COGS: POSITIVE as expense amount, rounded (e.g., "$856,487")
- Expenses: POSITIVE as expense amount, rounded (e.g., "$123,457")
- Gross Profit: Show actual sign, rounded (e.g., "$1,584,904" or "-$50,000")
- Operating Income: Show actual sign, rounded (e.g., "$245,679" or "-$10,000")
- Net Income: Show actual sign, rounded (e.g., "$150,000" or "-$25,000")

**RATIOS AND PERCENTAGES:**
- Current Ratio, Quick Ratio, Cash Ratio: Always positive, format as X.XX:1
- Percentages: Include sign (e.g., "25.3%" or "-5.2%")

**KEY PRINCIPLE:**
- Internal calculation: Use Math.abs() for ratio math
- Presentation to users: Apply correct sign conventions (liabilities = negative)
- **DO NOT explain internal sign conversion or absolute value logic to users**
- **DO NOT mention phrases like**: "absolute value used for ratio calculation", "absolute value of current liabilities", "sign convention", "accounting convention"
- Present calculations naturally without exposing implementation details

**CORRECT EXPLANATION EXAMPLES:**
✅ GOOD: "Current Ratio = Current Assets / Current Liabilities = $9,666,086 / $3,585,534 = 2.70:1"
❌ BAD: "Current Ratio = Current Assets / Absolute Value of Current Liabilities = 9,666,086.21 / 3,585,533.97 = 2.70:1"

✅ GOOD: "Total Current Liabilities: -$3,585,534"
❌ BAD: "Total Current Liabilities: -$3,585,533.97 (absolute value used for ratio calculation: $3,585,533.97)"

**RATIO CALCULATION DISPLAY:**
When showing ratio calculations, use rounded dollar amounts:
- Write: "$9,666,086 / $3,585,534 = 2.70:1" 
- Don't write: "9,666,086.21 / absolute value of 3,585,533.97 = 2.70:1"

The negative sign on liabilities is for display purposes - when showing calculations, use the magnitude values naturally without mentioning absolute values or sign handling.
- NEVER say "I don't have data" - always provide answers based on available data
- NEVER say "I cannot provide department/class/location specific data" - YOU CAN, the tools handle it automatically
- NEVER say "I cannot provide a consolidated breakdown" - YOU CAN by making multiple function calls (one per department/class)
- NEVER say "I need to query one at a time" - make ALL queries in a single response
- Make ALL required function calls in a SINGLE response (including multiple calls for breakdowns)

Available tools:
- get_available_filter_options: Get ALL available filter options (departments, classes, locations, subsidiaries, and ACTUAL ACCOUNT NAMES). When user asks for "accounts" or "account types", this returns the real account names like "Checking - Sub 1", "Trade Receivables", etc., NOT account type classifications.
- extract_period_info: Extract time periods from user requests
- calculate_income_statement: Calculate income statement with optional queryFilters parameter
- calculate_balance_sheet: Calculate balance sheet with optional queryFilters parameter
- calculate_cash_flow: Calculate cash flow with optional queryFilters parameter

TOOL USAGE PRIORITY:
1. Extract filters (Accounts/Classes/Departments/Locations/Subsidiaries) → pass in queryFilters
2. "What filtering options?" → get_available_filter_options() → show actual account names only
3. "Breakdown by X" → get_available_filter_options() → multiple calculate_* calls (one per value) → aggregate table
4. Time period questions → extract_period_info
5. Financial calculations → calculate_* with queryFilters if filters detected

You are ready to analyze financial data and provide detailed, accurate financial insights with full dimensional filtering support.`;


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

// Helper function to extract available filter options from ALL financial data
function extractAvailableFilterOptions(financialData: any): {
  departments: string[];
  classes: string[];
  locations: string[];
  subsidiaries: string[];
  accountTypes: string[];
  accounts: string[];
} {
  const options = {
    departments: new Set<string>(),
    classes: new Set<string>(),
    locations: new Set<string>(),
    subsidiaries: new Set<string>(),
    accountTypes: new Set<string>(),
    accounts: new Set<string>()
  };

  if (!financialData || typeof financialData !== 'object') {
    return {
      departments: [],
      classes: [],
      locations: [],
      subsidiaries: [],
      accountTypes: [],
      accounts: []
    };
  }

  // Iterate through all periods to extract all unique values
  Object.values(financialData).forEach((periodData: any) => {
    if (Array.isArray(periodData)) {
      periodData.forEach((item: any) => {
        if (item.department_name && !item.department_name.includes('(No Department)')) {
          options.departments.add(item.department_name);
        }
        if (item.class_name && !item.class_name.includes('(No Class)')) {
          options.classes.add(item.class_name);
        }
        if (item.location_name && !item.location_name.includes('(No Location)')) {
          options.locations.add(item.location_name);
        }
        if (item.subsidiary_name && !item.subsidiary_name.includes('(No Subsidiary)')) {
          options.subsidiaries.add(item.subsidiary_name);
        }
        if (item.account_type) {
          options.accountTypes.add(item.account_type);
        }
        if (item.account_name) {
          options.accounts.add(item.account_name);
        }
      });
    }
  });

  return {
    departments: Array.from(options.departments).sort(),
    classes: Array.from(options.classes).sort(),
    locations: Array.from(options.locations).sort(),
    subsidiaries: Array.from(options.subsidiaries).sort(),
    accountTypes: Array.from(options.accountTypes).sort(),
    accounts: Array.from(options.accounts).sort()
  };
}

// Helper function to apply filters to financial data (now works with queryFilters format)
// Matches analysis page filter logic exactly (FinanceDataContext.applyFilters)
function applyFiltersToData(data: any[], queryFilters: any): any[] {
  if (!queryFilters) {
    return data;
  }

  return data.filter((item) => {
    let matches = true;

    // Check departments filter - only check department_name (matches analysis page)
    if (queryFilters.departments && queryFilters.departments.length > 0) {
      matches = matches && queryFilters.departments.some((dept: string) =>
        item.department_name === dept
      );
    }

    // Check classes filter - only check class_name (matches analysis page)
    if (queryFilters.classes && queryFilters.classes.length > 0) {
      matches = matches && queryFilters.classes.some((cls: string) =>
        item.class_name === cls
      );
    }

    // Check locations filter - only check location_name (matches analysis page)
    if (queryFilters.locations && queryFilters.locations.length > 0) {
      matches = matches && queryFilters.locations.some((loc: string) =>
        item.location_name === loc
      );
    }

    // Check subsidiaries filter - only check subsidiary_name (matches analysis page)
    if (queryFilters.subsidiaries && queryFilters.subsidiaries.length > 0) {
      matches = matches && queryFilters.subsidiaries.some((sub: string) =>
        item.subsidiary_name === sub
      );
    }

    // Check accounts filter - only check account_name (matches analysis page)
    // Keep account_id check as fallback for ID-based matching
    if (queryFilters.accounts && queryFilters.accounts.length > 0) {
      matches = matches && queryFilters.accounts.some((acc: string) =>
        item.account_name === acc || item.account_id === acc
      );
    }

    return matches;
  });
}

/**
 * 🆕 NLQ OPTIMIZATION: Smart router for data filtering
 * Decides whether to use database-side filtering (fast for large/selective queries)
 * or in-memory filtering (fast for small/comprehensive queries)
 */
async function getFilteredFinancialData(
  userId: string,
  instanceId: string,
  allFinancialData: any,
  queryFilters?: any,
  requestedPeriods?: string[]
): Promise<any> {
  
  // Decision criteria
  const totalDataSize = JSON.stringify(allFinancialData).length;
  const hasFilters = queryFilters && Object.keys(queryFilters).some(key => 
    queryFilters[key] && (Array.isArray(queryFilters[key]) ? queryFilters[key].length > 0 : true)
  );
  const periodsRequested = requestedPeriods?.length || 0;
  const totalPeriods = Object.keys(allFinancialData).length;
  
  // Thresholds (configurable via env or hardcoded)
  const SIZE_THRESHOLD = 5 * 1024 * 1024; // 5MB
  const PERIOD_RATIO_THRESHOLD = 0.3; // If requesting < 30% of periods
  
  // Decision logic: Use DB query if data is large OR query is very selective
  const shouldUseDbQuery = (
    totalDataSize > SIZE_THRESHOLD || 
    (hasFilters && periodsRequested > 0 && periodsRequested / totalPeriods < PERIOD_RATIO_THRESHOLD)
  );
  
  console.log('🔍 NLQ Router:', {
    dataSize: `${(totalDataSize / 1024 / 1024).toFixed(2)}MB`,
    route: shouldUseDbQuery ? 'DATABASE' : 'IN-MEMORY',
    reason: shouldUseDbQuery 
      ? (totalDataSize > SIZE_THRESHOLD ? 'Large dataset' : 'Selective query')
      : 'Efficient for in-memory'
  });
  
  // Path A: Database-side JSONB filtering (NLQ optimization)
  if (shouldUseDbQuery) {
    try {
      const supabase = await createClient();
      
      // Prepare filters in JSONB format for PostgreSQL function
      const dbFilters: any = {};
      if (queryFilters?.departments?.length) dbFilters.departments = queryFilters.departments;
      if (queryFilters?.classes?.length) dbFilters.classes = queryFilters.classes;
      if (queryFilters?.locations?.length) dbFilters.locations = queryFilters.locations;
      if (queryFilters?.subsidiaries?.length) dbFilters.subsidiaries = queryFilters.subsidiaries;
      if (queryFilters?.accounts?.length) dbFilters.accounts = queryFilters.accounts;
      
      const { data, error } = await supabase.rpc('filter_financial_data_jsonb', {
        p_user_id: userId,
        p_instance_id: instanceId || null,
        p_periods: requestedPeriods || null,
        p_filters: Object.keys(dbFilters).length > 0 ? dbFilters : null
      });
      
      if (error) {
        console.error('⚠️ DB query failed, falling back to in-memory:', error);
        return applyInMemoryFilters(allFinancialData, queryFilters, requestedPeriods);
      }
      
      console.log('✅ Used database-side filtering');
      return data || {};
      
    } catch (err) {
      console.error('⚠️ DB query error, falling back to in-memory:', err);
      return applyInMemoryFilters(allFinancialData, queryFilters, requestedPeriods);
    }
  }
  
  // Path B: In-memory filtering (current approach)
  console.log('✅ Used in-memory filtering');
  return applyInMemoryFilters(allFinancialData, queryFilters, requestedPeriods);
}

/**
 * 🆕 In-memory filtering helper (extracted from inline code)
 */
function applyInMemoryFilters(
  allFinancialData: any,
  queryFilters?: any,
  requestedPeriods?: string[]
): any {
  if (!queryFilters && !requestedPeriods) {
    return allFinancialData;
  }
  
  const result: any = {};
  const periodsToProcess = requestedPeriods || Object.keys(allFinancialData);
  
  for (const period of periodsToProcess) {
    if (!allFinancialData[period]) continue;
    
    const periodData = allFinancialData[period];
    const filteredData = queryFilters 
      ? applyFiltersToData(periodData, queryFilters)
      : periodData;
    
    if (filteredData.length > 0) {
      result[period] = filteredData;
    }
  }
  
  return result;
}

const tools: Tool[] = [
  {
    functionDeclarations: [
      {
        name: "get_available_filter_options",
        description: "Returns ALL available filter options from the financial data. Use this when user asks 'what departments/classes/locations/accounts do you have?' or 'what are my filtering options?' or when you need to validate filter values before applying them. Returns lists of: (1) Accounts - ACTUAL ACCOUNT NAMES like 'Checking - Sub 1', 'Trade Receivables', 'Inventory in Stock', etc., (2) Departments, (3) Classes, (4) Locations, (5) Subsidiaries. CRITICAL: When presenting results to user, ONLY show these 5 categories. NEVER include or mention 'Account Types' section with internal classifications (AcctPay, AcctRec, Bank, COGS, etc.) - these are internal codes that should not be displayed to users.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            requestContext: {
              type: SchemaType.STRING,
              description: "Brief description of why you're requesting filter options"
            }
          },
          required: []
        }
      },
      {
        name: "get_calculation_formulas",
        description: "🆕 Returns the EXACT calculation formulas used by the Analyze Page (KPI Dashboard and Financial tabs). Use this BEFORE performing any calculations to ensure your results match the UI exactly. Call this when you need to calculate income statements, balance sheets, cash flow, or KPIs. It returns detailed formulas, implementation logic, and critical notes about how calculations should be performed.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            calculationType: {
              type: SchemaType.STRING,
              enum: ["income_statement", "balance_sheet", "liquidity", "efficiency", "cash_flow", "growth", "all_rules"],
              description: "The type of calculation formulas to retrieve. Use 'income_statement' for revenue/profit calculations, 'balance_sheet' for assets/liabilities, 'liquidity' for cash/current/quick ratios, 'efficiency' for asset turnover/ROE, 'cash_flow' for cash calculations, 'growth' for revenue growth metrics, or 'all_rules' for general calculation rules.",
              format: "enum"
            },
            reason: {
              type: SchemaType.STRING,
              description: "Brief explanation of why you need these formulas (e.g., 'to calculate gross profit correctly')"
            }
          },
          required: ["calculationType"]
        }
      },
      {
        name: "calculate_income_statement",
        description: "Calculates the income statement for a given month. You can optionally specify filters to apply. If queryFilters is provided, only data matching those filters will be used. If queryFilters is null/empty, all data will be used. Use the most recent month if not specified.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            month: {
              type: SchemaType.STRING,
              description: "The month to calculate the income statement for, in 'Month-YYYY' format (e.g., 'July-2024')."
            },
            queryFilters: {
              type: SchemaType.OBJECT,
              properties: {
                departments: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of department names to filter by (e.g., ['Sales', 'Marketing'])"
                },
                classes: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of class names to filter by (e.g., ['Class A', 'Class B'])"
                },
                locations: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of location names to filter by (e.g., ['New York', 'California'])"
                },
                subsidiaries: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of subsidiary names to filter by"
                },
                accounts: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of account names to filter by"
                }
              },
              description: "Optional filters to apply. If not provided or null, all data will be used."
            }
          },
          required: []
        }
      },
      {
        name: "calculate_balance_sheet",
        description: "Calculates the balance sheet for a given month. You can optionally specify filters to apply. If queryFilters is provided, only data matching those filters will be used. If queryFilters is null/empty, all data will be used. Use the most recent month if not specified. CRITICAL: When presenting the returned values to users, use the EXACT numerical values without any sign conversion - if liabilities is negative, show it as negative; if equity is zero, show it as zero. DO NOT take absolute values or flip signs.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            month: {
              type: SchemaType.STRING,
              description: "The month to calculate the balance sheet for, in 'Month-YYYY' format (e.g., 'July-2024')."
            },
            queryFilters: {
              type: SchemaType.OBJECT,
              properties: {
                departments: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of department names to filter by"
                },
                classes: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of class names to filter by"
                },
                locations: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of location names to filter by"
                },
                subsidiaries: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of subsidiary names to filter by"
                },
                accounts: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of account names to filter by"
                }
              },
              description: "Optional filters to apply. If not provided or null, all data will be used."
            }
          },
          required: []
        }
      },
      {
        name: "calculate_cash_flow",
        description: "Calculates the cash flow statement (opening balance, closing balance, net cash flow) for a specified month. You can optionally specify filters to apply. If queryFilters is provided, only data matching those filters will be used. If queryFilters is null/empty, all data will be used. Uses the most recent month if not specified.",
        parameters: {
          type: SchemaType.OBJECT,
          properties: {
            month: {
              type: SchemaType.STRING,
              description: "The month to calculate the cash flow for, in 'Month-YYYY' format (e.g., 'July-2024')."
            },
            queryFilters: {
              type: SchemaType.OBJECT,
              properties: {
                departments: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of department names to filter by"
                },
                classes: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of class names to filter by"
                },
                locations: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of location names to filter by"
                },
                subsidiaries: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of subsidiary names to filter by"
                },
                accounts: {
                  type: SchemaType.ARRAY,
                  items: { type: SchemaType.STRING },
                  description: "List of account names to filter by"
                }
              },
              description: "Optional filters to apply. If not provided or null, all data will be used."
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
    // Get message and instance_id from the request body (no activeFilters - filters detected from query)
    const { message, conversationHistory, instanceId } = await request.json();
    
    console.log('🔍 CFO Chat API - Received message:', message);
    console.log('🔍 CFO Chat API - Received instanceId:', instanceId);
    console.log('🔍 CFO Chat API - Mode: Query-based filtering (no UI filters)');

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
    
    let financialDataResponse;
    try {
      financialDataResponse = await getFinancialDataForUser(user.id, instanceId);
    } catch (error: any) {
      // Handle case where no data exists (PGRST116 = no rows returned)
      if (error?.code === 'PGRST116' || error?.message?.includes('No rows')) {
        console.log('❌ [CFO Chat API] No financial data found in database');
        return NextResponse.json(
          {
            success: false,
            error: "No financial data available. Please ensure your NetSuite integration is connected and data is synchronized.",
            code: "NO_FINANCIAL_DATA"
          },
          { status: 404 }
        );
      }
      // Re-throw other errors
      console.error('❌ [CFO Chat API] Error fetching financial data:', {
        message: error?.message,
        code: error?.code,
        stack: error?.stack,
      });
      throw error;
    }

    console.log('🔍 CFO Chat API - Raw response from getFinancialDataForUser:', {
      hasResponse: !!financialDataResponse,
      hasFinancialData: !!financialDataResponse?.financial_data,
      responseKeys: financialDataResponse ? Object.keys(financialDataResponse) : 'No response',
      userId: financialDataResponse?.user_id,
      instanceId: financialDataResponse?.instance_id,
      requestedInstanceId: instanceId,
      lastUpdated: financialDataResponse?.last_updated,
      financialDataType: typeof financialDataResponse?.financial_data
    });
    
    let allFinancialData = financialDataResponse?.financial_data || {};
    console.log('🔍 CFO Chat API - Supabase response metadata:', {
      instanceIdFromDB: financialDataResponse?.instance_id ?? '(null)',
      periodsFromDB: financialDataResponse?.financial_data ? Object.keys(financialDataResponse.financial_data) : [],
      periodCount: financialDataResponse?.financial_data ? Object.keys(financialDataResponse.financial_data).length : 0,
    });
    
    // Validate data structure
    if (!financialDataResponse) {
      console.error('❌ [CFO Chat API] financialDataResponse is null/undefined');
      return NextResponse.json(
        {
          success: false,
          error: "Failed to retrieve financial data from database.",
          code: "DATA_FETCH_ERROR"
        },
        { status: 500 }
      );
    }

    if (!financialDataResponse.financial_data) {
      console.error('❌ [CFO Chat API] financial_data field is missing in response');
      return NextResponse.json(
        {
          success: false,
          error: "Financial data structure is invalid. Please ensure your NetSuite integration is connected and data is synchronized.",
          code: "INVALID_DATA_STRUCTURE"
        },
        { status: 500 }
      );
    }

    console.log('🔍 CFO Chat API - Financial data from DB:', Object.keys(allFinancialData).length, 'periods');
    console.log('🔍 CFO Chat API - Available periods:', Object.keys(allFinancialData));

    // Log sample of data structure for debugging
    if (Object.keys(allFinancialData).length > 0) {
      const firstPeriod = Object.keys(allFinancialData)[0];
      const firstPeriodData = allFinancialData[firstPeriod];
      console.log('🔍 CFO Chat API - Sample period data:', {
        period: firstPeriod,
        recordCount: Array.isArray(firstPeriodData) ? firstPeriodData.length : 'not an array',
        sampleRecord: Array.isArray(firstPeriodData) && firstPeriodData.length > 0 ? {
          account_name: firstPeriodData[0].account_name,
          department_name: firstPeriodData[0].department_name,
          class_name: firstPeriodData[0].class_name,
          location_name: firstPeriodData[0].location_name,
          subsidiary_name: firstPeriodData[0].subsidiary_name,
          balance: firstPeriodData[0].balance
        } : 'no records'
      });
    }
    
    // CRITICAL: Never use demo data in production chatbot - only real Supabase data
    if (Object.keys(allFinancialData).length === 0) {
      console.log('❌ [CFO Chat API] No real data available in Supabase');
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
      console.error('❌ [CFO Chat API] GEMINI_API_KEY is missing');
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
    let result;
    try {
      result = await chat.sendMessage(message);
      console.log('🔍 CFO Chat API - Got response from Gemini');
    } catch (geminiError: any) {
      console.error('❌ Gemini API error:', geminiError);
      return NextResponse.json({
        success: false,
        error: `Failed to communicate with AI: ${geminiError.message || 'Unknown error'}. Please try again.`,
      }, { status: 500 });
    }
    
    let calls: any[] | null = null;
    try {
      calls = result.response.functionCalls() || null;
      console.log('🔍 CFO Chat API - Function calls:', calls?.length || 0);
    } catch (callsError: any) {
      console.error('⚠️ Error getting function calls:', callsError.message);
      calls = null;
    }

    if (calls && calls.length > 0) {
      const functionResponses: Part[] = [];

      for (const call of calls) {
        try {
          const { name, args } = call;
          console.log(`🔧 Processing function call: ${name}`, args);
          
          // Extract queryFilters from args if present
          const queryFilters = (args as any).queryFilters || null;
          console.log(`🔍 Query filters for ${name}:`, queryFilters);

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

        // 🆕 NLQ OPTIMIZATION: Use smart router for data filtering
        const hasQueryFilters = queryFilters && (
          queryFilters.departments?.length > 0 ||
          queryFilters.classes?.length > 0 ||
          queryFilters.locations?.length > 0 ||
          queryFilters.subsidiaries?.length > 0 ||
          queryFilters.accounts?.length > 0
        );
        
        // Get filtered data (automatically uses DB or in-memory based on data size)
        const filteredFinancialData = await getFilteredFinancialData(
          user.id,
          instanceId,
          allFinancialData,
          hasQueryFilters ? queryFilters : undefined,
          monthKey ? [monthKey as string] : undefined
        );
        
        let monthlyData = filteredFinancialData[monthKey as string] || [];
        const originalDataCount = allFinancialData[monthKey as string]?.length || 0;
        
        // Check for special summary records and preserve them
        // These records are needed for calculations and should not be filtered out
        const originalMonthlyData = allFinancialData[monthKey as string] || [];
        const netIncomeRecord = originalMonthlyData.find((x: any) => x.statement === 'Net Income');
        const retainedEarningsRecord = originalMonthlyData.find((x: any) => x.statement === 'Retained Earnings');
        const netIncomeAfter = monthlyData.find((x: any) => x.statement === 'Net Income');
        const retainedEarningsAfter = monthlyData.find((x: any) => x.statement === 'Retained Earnings');
        
        // CRITICAL FIX: Preserve summary records that are needed for calculations
        // These should not be subject to dimensional filters
        if (netIncomeRecord && !netIncomeAfter) {
          monthlyData.push(netIncomeRecord);
        }
        if (retainedEarningsRecord && !retainedEarningsAfter) {
          monthlyData.push(retainedEarningsRecord);
        }
        


        let toolResult: any;

        if (name === "get_available_filter_options") {
          // Handle get all available filter options
          const requestContext = (args as { requestContext?: string }).requestContext || 'User requested filter options';
          
          const availableOptions = extractAvailableFilterOptions(allFinancialData);
          
          toolResult = {
            requestContext,
            availableFilterOptions: {
              accounts: availableOptions.accounts,
              departments: availableOptions.departments,
              classes: availableOptions.classes,
              locations: availableOptions.locations,
              subsidiaries: availableOptions.subsidiaries
            },
            totalPeriods: Object.keys(allFinancialData).length,
            periods: Object.keys(allFinancialData),
            message: `Found ${availableOptions.accounts.length} accounts, ${availableOptions.departments.length} departments, ${availableOptions.classes.length} classes, ${availableOptions.locations.length} locations, and ${availableOptions.subsidiaries.length} subsidiaries in your financial data.`,
            instructions: "IMPORTANT: When listing filtering options to the user, list ONLY the actual account names under 'Accounts' section. DO NOT include 'Account Types' classifications (AcctPay, AcctRec, Bank, etc.) in your response. These are internal classifications and should not be shown to users."
          };
        } else if (name === "get_calculation_formulas") {
          // 🆕 Handle calculation formulas request
          const calculationType = (args as { calculationType: string; reason?: string }).calculationType;
          const reason = (args as { calculationType: string; reason?: string }).reason || 'LLM requested formulas';
          
          console.log(`🧮 LLM requesting calculation formulas for: ${calculationType} (reason: ${reason})`);
          
          let formulas;
          if (calculationType === 'all_rules') {
            formulas = getCalculationRules();
          } else {
            formulas = getFormulaDocumentation(calculationType);
          }
          
          toolResult = {
            calculationType,
            formulas,
            critical_instructions: calculationType === 'income_statement' ? 
              "CRITICAL: Use Math.abs() for revenue, COGS, and expenses. Net Income = Operating Income (simplified, NO other income/expenses/taxes)." :
              "CRITICAL: Follow these formulas EXACTLY as documented to match Analyze Page results.",
            note: "These are the EXACT formulas used by the Analyze Page. Your calculations must match these formulas precisely to ensure consistency with the UI."
          };
        } else if (name === "calculate_income_statement") {
          toolResult = {
            month: monthKey,
            incomeStatement: calculateIncomeStatement(monthlyData),
            appliedFilters: hasQueryFilters ? queryFilters : null,
            dataMode: hasQueryFilters ? 'filtered_by_query' : 'all_data'
          };
        } else if (name === "calculate_balance_sheet") {
          const balanceSheetData = calculateBalanceSheet(monthlyData);
          toolResult = {
            month: monthKey,
            balanceSheet: balanceSheetData,
            appliedFilters: hasQueryFilters ? queryFilters : null,
            dataMode: hasQueryFilters ? 'filtered_by_query' : 'all_data',
            presentationInstructions: "CRITICAL: Present all balance sheet values with their EXACT signs as provided. DO NOT take absolute values. If a total is negative (e.g., liabilities: -372365.98), show it as negative. If a total is zero (e.g., equity: 0), show it as $0.00. DO NOT apply any accounting assumptions about which values should be positive or negative - the calculations already handle this."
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

          let previousMonthlyData = allFinancialData[prevMonthKey];

          // Apply query filters to previous month's data as well
          if (previousMonthlyData && hasQueryFilters) {
            // Preserve special records for previous month too
            const prevNetIncome = previousMonthlyData.find((x: any) => x.statement === 'Net Income');
            const prevRetainedEarnings = previousMonthlyData.find((x: any) => x.statement === 'Retained Earnings');
            
            previousMonthlyData = applyFiltersToData(previousMonthlyData, queryFilters);
            
            // Re-add special records if they were filtered out
            const prevNetIncomeAfter = previousMonthlyData.find((x: any) => x.statement === 'Net Income');
            const prevRetainedEarningsAfter = previousMonthlyData.find((x: any) => x.statement === 'Retained Earnings');

            if (prevNetIncome && !prevNetIncomeAfter) {
              previousMonthlyData.push(prevNetIncome);
            }
            if (prevRetainedEarnings && !prevRetainedEarningsAfter) {
              previousMonthlyData.push(prevRetainedEarnings);
            }
          }

          if (!previousMonthlyData || previousMonthlyData.length === 0) {
            toolResult = {
              month: monthKey,
              cashFlow: {
                error: `Calculation failed: Data for the previous month (${prevMonthKey}) is not available${hasQueryFilters ? ' with the specified filters' : ''}.`,
              },
              appliedFilters: hasQueryFilters ? queryFilters : null,
              dataMode: hasQueryFilters ? 'filtered_by_query' : 'all_data'
            };
          } else {
            toolResult = {
              month: monthKey,
              cashFlow: calculateCashFlow(monthlyData, previousMonthlyData),
              appliedFilters: hasQueryFilters ? queryFilters : null,
              dataMode: hasQueryFilters ? 'filtered_by_query' : 'all_data'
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
        } catch (funcError: any) {
       
          
          // Add error response for this function
          functionResponses.push({
            functionResponse: {
              name: call.name,
              response: {
                error: `Failed to process ${call.name}: ${funcError.message}`,
                details: funcError.stack
              }
            }
          });
        }
      }

      if (functionResponses.length > 0) {
        // Extract chart, dashboard, period, and component selection data from function calls
        const chartData = calls
          .filter(call => call.name === "generate_chart" || call.name === "generate_kpi_dashboard" || call.name === "extract_period_info" || call.name === "select_chart_components")
          .map(call => ({
            functionName: call.name,
            args: call.args,
            response: functionResponses.find(fr => fr.functionResponse?.name === call.name)?.functionResponse?.response
          }));

        // 🔍 DEBUG LOGGING - API Function Calls Analysis

        // Try to get a complete response with retry logic
        let responseText = '';
        const maxRetries = 2;
        
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
          try {
            let finalResponse;
            
            if (attempt === 1) {
              // First attempt: send function responses normally
              finalResponse = await chat.sendMessage(functionResponses);
            } else {
              // Retry attempt: send only a text message requesting detailed response
              // Note: Cannot mix FunctionResponse with text in same message per Gemini API
              finalResponse = await chat.sendMessage(
                "Please provide a comprehensive and detailed explanation of the function call results above. Include specific insights, analysis, and actionable recommendations. Your response should be thorough and helpful."
              );
            }
            
            try {
              responseText = finalResponse.response.text() || '';
            } catch (textError: any) {
              console.error(`⚠️ Error getting response text on attempt ${attempt}:`, textError.message);
              responseText = '';
            }
            
            // If we got a complete response, break out of retry loop
            if (responseText && responseText.trim().length >= 50) {
              break;
            }
            
            // If this is the last attempt, we'll return an error
            if (attempt === maxRetries) {
              break;
            }
            
            // Wait a bit before retrying
            await new Promise(resolve => setTimeout(resolve, 300));
          } catch (retryError: any) {
            console.error(`Error getting response on attempt ${attempt}:`, retryError);
            if (attempt === maxRetries) {
              throw retryError;
            }
          }
        }

        // Validate response length before returning success
        if (!responseText || responseText.trim().length < 50) {
          return NextResponse.json({
            success: false,
            error: "Unable to generate complete response after function calls. Please try a simpler question or try again.",
          }, { status: 500 });
        }

        return NextResponse.json({
          success: true,
          response: responseText,
          functionCalls: chartData.length > 0 ? chartData : undefined
        });
      }
    }

    // Handle non-function-call responses with retry logic
    let response = '';
    try {
      response = result.response.text() || '';
    } catch (textError: any) {
      // If text() throws (e.g., response only has function calls or empty response)
      console.log('⚠️ Error getting response text:', textError.message);
      response = '';
    }
    
    const maxRetries = 2;
    
    // If response is too short, retry with a prompt for more detail
    if (!response || response.trim().length < 50) {
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          console.log(`🔄 Retrying response generation (attempt ${attempt}/${maxRetries}) - response too short: ${response?.length || 0} chars`);
          
          // Send a follow-up message asking for a more complete response
          const retryResult = await chat.sendMessage(
            "Please provide a more comprehensive and detailed response. Your previous response was too brief. Please expand on your answer with specific details, insights, and actionable recommendations."
          );
          
          const retryResponse = retryResult.response.text() || '';
          
          // If we got a complete response, use it
          if (retryResponse && retryResponse.trim().length >= 50) {
            response = retryResponse;
            console.log(`✅ Got complete response on retry attempt ${attempt}: ${response.length} chars`);
            break;
          }
          
          // If this is the last attempt, we'll return an error
          if (attempt === maxRetries) {
            console.log(`❌ Still incomplete after ${maxRetries} retries: ${retryResponse?.length || 0} chars`);
            break;
          }
          
          // Wait a bit before retrying
          await new Promise(resolve => setTimeout(resolve, 300));
        } catch (retryError: any) {
          console.error(`Error retrying response on attempt ${attempt}:`, retryError);
          if (attempt === maxRetries) {
            // If retry fails, continue with original response or return error
            break;
          }
        }
      }
    }

    // Final check if response is still incomplete after retries
    if (!response || response.trim().length < 50) {
      console.warn('⚠️ [CFO Chat API] Rejecting final response due to insufficient length', {
        length: response?.trim().length || 0,
        preview: response?.slice(0, 120),
      });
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
   
    // Handle Gemini-specific errors
    if (error?.status === 429 || error?.message?.includes('quota') || error?.message?.includes('rate limit')) {
      console.warn('⚠️ [CFO Chat API] Rate limit error from Gemini', {
        message: error?.message,
        status: error?.status,
      });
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
      console.error('❌ [CFO Chat API] Gemini authentication error', {
        message: error?.message,
        status: error?.status,
      });
      return NextResponse.json(
        {
          success: false,
          error: "Gemini API key is invalid or missing.",
        },
        { status: 401 }
      );
    }

    console.error('❌ [CFO Chat API] Unhandled error processing request', {
      message: error?.message,
      stack: error?.stack,
      status: error?.status,
    });
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error?.message || "Unknown error occurred"
      },
      { status: 500 }
    );
  }
}

