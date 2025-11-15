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
  const latestMonth = months[months.length - 1] || 'No data';
  
  // Extract ALL available filter options from financial data
  const availableFilterOptions = extractAvailableFilterOptions(providedFinancialData);
  
  // Format available filter options for LLM (limit to 20 per dimension for token efficiency)
  const formatOptions = (arr: string[], max: number = 20): string => {
    if (arr.length === 0) return 'None available';
    if (arr.length <= max) return arr.join(', ');
    return `${arr.slice(0, max).join(', ')} (${arr.length - max} more available)`;
  };
  
  return `
You are a CFO-style financial analyst for the user.

You have access to structured financial data by period.  
Available periods: ${months.join(', ') || 'none'}.  
Latest period: ${latestMonth}.

AVAILABLE FILTER DIMENSIONS (from the data):
- Accounts: ${formatOptions(availableFilterOptions.accounts, 30)}
- Departments: ${formatOptions(availableFilterOptions.departments)}
- Classes: ${formatOptions(availableFilterOptions.classes)}
- Locations: ${formatOptions(availableFilterOptions.locations)}
- Subsidiaries: ${formatOptions(availableFilterOptions.subsidiaries)}

CORE RULES
- All sums, aggregations, and accounting logic come from tools. Do NOT invent numbers.
- If you need numbers, call a calculation tool and base your answer only on its output.
- If a number is not in the tool result, say you don’t have that figure instead of guessing.
- Use the periods actually available in the data (above) when talking about “last month”, “previous month”, etc.

TOOL USAGE
- To list what can be filtered (accounts, departments, locations, etc.): use get_available_filter_options.
- To get a single-period statement:
  • Income statement → calculate_income_statement  
  • Balance sheet → calculate_balance_sheet  
  • Cash flow → calculate_cash_flow
- Before calling a statement tool, extract any filters the user mentions:
  • departments, classes, locations, subsidiaries, accounts
  and pass them via queryFilters.

FILTERING BEHAVIOR
- Multiple values in the same dimension use OR logic (e.g. Sales OR Marketing).
- Multiple dimensions at once use AND logic (e.g. Sales AND US West).
- If the user asks for “what can I filter by?”, call get_available_filter_options and present:
  Accounts, Departments, Classes, Locations, Subsidiaries.
- Do NOT mention internal account_type codes (AcctRec, AcctPay, COGS, etc.). Only show real account names.

NUMBERS & SIGNS
- All numbers returned by calculation tools are already in user-facing sign form.
- Show them exactly as they appear in the tool result. Do not flip signs or take absolute values.
- For balance sheet totals (assets, liabilities, equity), if a total is negative in the tool result, display it as negative (e.g. “($372,365.98)”).

RESPONSE FORMAT
1. Start with a short textual summary (2–4 clear sentences, no tables yet).
2. Then show a markdown table with the key figures the user asked about.
3. End with 2–3 short recommendations or observations (bulleted).
4. Optionally suggest 2–3 follow-up questions the user might want to explore next.

Always mention the exact period(s) you are using (e.g. “October 2025” or “from July 2025 to October 2025”).`;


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
function applyFiltersToData(data: any[], queryFilters: any): any[] {
  if (!queryFilters) {
    return data;
  }

  return data.filter((item) => {
    let matches = true;

    // Check departments filter
    if (queryFilters.departments && queryFilters.departments.length > 0) {
      matches = matches && queryFilters.departments.some((dept: string) =>
        item.department_name === dept || item.department === dept
      );
    }

    // Check classes filter
    if (queryFilters.classes && queryFilters.classes.length > 0) {
      matches = matches && queryFilters.classes.some((cls: string) =>
        item.class_name === cls || item.class === cls
      );
    }


    
    // Check locations filter
    if (queryFilters.locations && queryFilters.locations.length > 0) {
      matches = matches && queryFilters.locations.some((loc: string) =>
        item.location_name === loc || item.location === loc
      );
    }

    // Check subsidiaries filter
    if (queryFilters.subsidiaries && queryFilters.subsidiaries.length > 0) {
      matches = matches && queryFilters.subsidiaries.some((sub: string) =>
        item.subsidiary_name === sub || item.subsidiary === sub
      );
    }

    // Check accounts filter
    if (queryFilters.accounts && queryFilters.accounts.length > 0) {
      matches = matches && queryFilters.accounts.some((acc: string) =>
        item.account_name === acc || 
        item.account_id === acc || 
        item.account === acc
      );
    }

    return matches;
  });
}

// Helper: build a lightweight OPEX debug breakdown to compare with Analyze page
function buildOpexDebug(items: any[]): Array<{ account_name: string; account_type: string; value: number }> {
  if (!Array.isArray(items)) return [];
  // Only income statement items
  const incomeItems = items.filter(i => i && i.statement === 'Income Statement');
  // OPEX classification mirrors Analyze: Expense accounts (including Depreciation/Amortization which are Expense)
  const opexLike = incomeItems.filter(i => {
    const t = (i.account_type || '').toString();
    return t === 'Expense';
  });
  // Convert to signed values (Expense has debit normal → positive)
  const rows = opexLike.map(i => {
    const raw = parseFloat(i.balance || i.amount || '0') || 0;
    const value = raw; // debit-normal for Expense
    return {
      account_name: i.account_name || 'Unknown',
      account_type: i.account_type || 'Expense',
      value
    };
  });
  // Sort descending by value
  rows.sort((a, b) => b.value - a.value);
  return rows.slice(0, 15);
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

    // Helper: basic sleep
    const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
    // Helper: detect transient 503 from provider
    const isOverloadedError = (err: any) =>
      err?.status === 503 || (typeof err?.message === 'string' && err.message.includes('503 Service Unavailable'));
    // Helper: send with retries and jittered exponential backoff
    const sendWithRetries = async (sendFn: () => Promise<any>, label: string) => {
      const delays = [500, 1500, 3000]; // ms
      let lastError: any;
      for (let attempt = 0; attempt <= delays.length; attempt++) {
        try {
          if (attempt > 0) {
            console.log(`⏳ Retry ${attempt}/${delays.length} for ${label}...`);
          }
          const res = await sendFn();
          return res;
        } catch (err: any) {
          lastError = err;
          const retriable = isOverloadedError(err);
          console.error(`⚠️ ${label} failed${retriable ? ' (overloaded)' : ''}:`, err?.message || err);
          if (!retriable || attempt === delays.length) break;
          const base = delays[attempt];
          const jitter = base * (0.8 + Math.random() * 0.4);
          await sleep(Math.floor(jitter));
        }
      }
      throw lastError;
    };

    console.log('🔍 CFO Chat API - Sending message to Gemini...');
    let modelResponse = await sendWithRetries(() => chat.sendMessage(message), 'gemini.initial_send');
    console.log('🔍 CFO Chat API - Got response from Gemini');

    const MAX_TOOL_ITERATIONS = 6;
    let lastFunctionCallMetadata:
      Array<{ functionName: string; args: any; response: any }> | undefined;

    for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
      let calls: any[] = [];
      try {
        calls = modelResponse.response.functionCalls?.() || [];
        console.log('🔍 CFO Chat API - Function calls:', calls.length);
      } catch (callsError: any) {
        console.error('⚠️ Error getting function calls:', callsError.message);
        calls = [];
      }

      if (!calls.length) {
        break;
      }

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

        let monthlyData = allFinancialData[monthKey as string] || [];
        
        // Check for special summary records before filtering
        const netIncomeRecord = monthlyData.find((x: any) => x.statement === 'Net Income');
        const retainedEarningsRecord = monthlyData.find((x: any) => x.statement === 'Retained Earnings');
        

        
        // Apply query-based filters to the data before calculations
        const originalDataCount = monthlyData.length;
        const hasQueryFilters = queryFilters && (
          queryFilters.departments?.length > 0 ||
          queryFilters.classes?.length > 0 ||
          queryFilters.locations?.length > 0 ||
          queryFilters.subsidiaries?.length > 0 ||
          queryFilters.accounts?.length > 0
        );
        
        if (hasQueryFilters) {
          monthlyData = applyFiltersToData(monthlyData, queryFilters);
          
          // Check if special records survived filtering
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
        }
        


        let toolResult: any;

        if (name === "get_available_filter_options") {
          // Handle get all available filter options
          const requestContext = (args as { requestContext?: string }).requestContext || 'User requested filter options';
          
          const availableOptions = extractAvailableFilterOptions(allFinancialData);
          console.log('🧭 get_available_filter_options - extracted options:', {
            accounts: availableOptions.accounts.length,
            departments: availableOptions.departments.length,
            classes: availableOptions.classes.length,
            locations: availableOptions.locations.length,
            subsidiaries: availableOptions.subsidiaries.length,
            sampleSubsidiaries: availableOptions.subsidiaries.slice(0, 5),
          });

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
        } else if (name === "calculate_income_statement") {
          const opexDebug = process.env.CFO_DEBUG_OPEX === '1'
            ? buildOpexDebug(monthlyData)
            : undefined;
          toolResult = {
            month: monthKey,
            incomeStatement: calculateIncomeStatement(monthlyData),
            appliedFilters: hasQueryFilters ? queryFilters : null,
            dataMode: hasQueryFilters ? 'filtered_by_query' : 'all_data',
            debug: opexDebug ? { opexTopContributors: opexDebug } : undefined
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
            try {
              const summaryPreview = JSON.stringify(toolResult).substring(0, 300);
              console.log(`📤 Tool response ready for ${name}`, { summaryPreview });
            } catch (logError) {
              console.log(`⚠️ Failed to serialize tool result for ${name}:`, (logError as Error).message);
            }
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

      if (!functionResponses.length) {
        break;
      }

      const chartData = calls
        .filter(call => call.name === "generate_chart" || call.name === "generate_kpi_dashboard" || call.name === "extract_period_info" || call.name === "select_chart_components")
        .map(call => ({
          functionName: call.name,
          args: call.args,
          response: functionResponses.find(fr => fr.functionResponse?.name === call.name)?.functionResponse?.response
        }));

      if (chartData.length > 0) {
        lastFunctionCallMetadata = chartData;
      }

      modelResponse = await sendWithRetries(() => chat.sendMessage(functionResponses), `gemini.tool_iteration_${iteration + 1}`);
      console.log('🔍 CFO Chat API - Continuing after tool responses (iteration %d)', iteration + 1);
    }

    let response = '';
    try {
      response = modelResponse.response.text() || '';
    } catch (textError: any) {
      console.log('⚠️ Error getting response text:', textError.message);
      response = '';
    }

    // Fallback: if response is empty after retries, try OpenAI tool-calling (if configured) mirroring Gemini behavior
    if (!response || !response.trim()) {
      console.log('⚠️ Empty Gemini response after retries. Attempting OpenAI tool-calling fallback...');
      const openaiKey = process.env.OPENAI_API_KEY;
      const openaiModel = process.env.OPENAI_MODEL || 'gpt-4o-mini';
      if (openaiKey) {
        try {
          // Define OpenAI tools mirroring our Gemini function interfaces
          const openaiTools = [
            {
              type: 'function',
              function: {
                name: 'get_available_filter_options',
                description: 'List available filter options (accounts, departments, classes, locations, subsidiaries).',
                parameters: {
                  type: 'object',
                  properties: {
                    requestContext: { type: 'string' }
                  },
                  additionalProperties: false
                }
              }
            },
            {
              type: 'function',
              function: {
                name: 'calculate_income_statement',
                description: 'Calculate income statement for a month with optional queryFilters.',
                parameters: {
                  type: 'object',
                  properties: {
                    month: { type: 'string' },
                    queryFilters: {
                      type: 'object',
                      properties: {
                        departments: { type: 'array', items: { type: 'string' } },
                        classes: { type: 'array', items: { type: 'string' } },
                        locations: { type: 'array', items: { type: 'string' } },
                        subsidiaries: { type: 'array', items: { type: 'string' } },
                        accounts: { type: 'array', items: { type: 'string' } }
                      },
                      additionalProperties: false
                    }
                  },
                  additionalProperties: false
                }
              }
            },
            {
              type: 'function',
              function: {
                name: 'calculate_balance_sheet',
                description: 'Calculate balance sheet for a month with optional queryFilters.',
                parameters: {
                  type: 'object',
                  properties: {
                    month: { type: 'string' },
                    queryFilters: {
                      type: 'object',
                      properties: {
                        departments: { type: 'array', items: { type: 'string' } },
                        classes: { type: 'array', items: { type: 'string' } },
                        locations: { type: 'array', items: { type: 'string' } },
                        subsidiaries: { type: 'array', items: { type: 'string' } },
                        accounts: { type: 'array', items: { type: 'string' } }
                      },
                      additionalProperties: false
                    }
                  },
                  additionalProperties: false
                }
              }
            },
            {
              type: 'function',
              function: {
                name: 'calculate_cash_flow',
                description: 'Calculate cash flow for a month (and previous month if available) with optional queryFilters.',
                parameters: {
                  type: 'object',
                  properties: {
                    month: { type: 'string' },
                    queryFilters: {
                      type: 'object',
                      properties: {
                        departments: { type: 'array', items: { type: 'string' } },
                        classes: { type: 'array', items: { type: 'string' } },
                        locations: { type: 'array', items: { type: 'string' } },
                        subsidiaries: { type: 'array', items: { type: 'string' } },
                        accounts: { type: 'array', items: { type: 'string' } }
                      },
                      additionalProperties: false
                    }
                  },
                  additionalProperties: false
                }
              }
            }
          ];

          // Messages start with our system prompt then the user message
          const openaiMessages: Array<any> = [
            { role: 'system', content: masterCFOPrompt },
            { role: 'user', content: message }
          ];

          const openaiSend = async (msgs: any[]) => {
            const res = await fetch('https://api.openai.com/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${openaiKey}`,
              },
              body: JSON.stringify({
                model: openaiModel,
                messages: msgs,
                tools: openaiTools,
                tool_choice: 'auto',
                temperature: 0.5,
              }),
            });
            if (!res.ok) {
              const errTxt = await res.text();
              throw new Error(`OpenAI error ${res.status}: ${errTxt}`);
            }
            return res.json();
          };

          // Helper to resolve month and data, and compute results using our existing helpers
          const handleOpenAiToolCall = (name: string, rawArgs: any) => {
            const args = rawArgs || {};
            const queryFilters = (args as any).queryFilters || null;
            let month = (args as any).month as string | undefined;
            let monthKey: string | undefined;
            if (month) {
              const [monthName, year] = month.split("-");
              if (monthName && year) {
                monthKey = `${monthName.toLowerCase()}-${year}`;
              }
            } else {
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
            let monthlyData: any[] = allFinancialData[monthKey as string] || [];
            const netIncomeRecord = monthlyData.find((x: any) => x.statement === 'Net Income');
            const retainedEarningsRecord = monthlyData.find((x: any) => x.statement === 'Retained Earnings');
            const hasQueryFilters = queryFilters && (
              queryFilters.departments?.length > 0 ||
              queryFilters.classes?.length > 0 ||
              queryFilters.locations?.length > 0 ||
              queryFilters.subsidiaries?.length > 0 ||
              queryFilters.accounts?.length > 0
            );
            if (hasQueryFilters) {
              monthlyData = applyFiltersToData(monthlyData, queryFilters);
              const netIncomeAfter = monthlyData.find((x: any) => x.statement === 'Net Income');
              const retainedEarningsAfter = monthlyData.find((x: any) => x.statement === 'Retained Earnings');
              if (netIncomeRecord && !netIncomeAfter) monthlyData.push(netIncomeRecord);
              if (retainedEarningsRecord && !retainedEarningsAfter) monthlyData.push(retainedEarningsRecord);
            }
            if (name === 'get_available_filter_options') {
              const requestContext = (args as any).requestContext || 'User requested filter options';
              const availableOptions = extractAvailableFilterOptions(allFinancialData);
              return {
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
              };
            }
            if (name === 'calculate_income_statement') {
              const opexDebug = process.env.CFO_DEBUG_OPEX === '1'
                ? buildOpexDebug(monthlyData)
                : undefined;
              return {
                month: monthKey,
                incomeStatement: calculateIncomeStatement(monthlyData),
                appliedFilters: hasQueryFilters ? queryFilters : null,
                dataMode: hasQueryFilters ? 'filtered_by_query' : 'all_data',
                debug: opexDebug ? { opexTopContributors: opexDebug } : undefined
              };
            }
            if (name === 'calculate_balance_sheet') {
              return {
                month: monthKey,
                balanceSheet: calculateBalanceSheet(monthlyData),
                appliedFilters: hasQueryFilters ? queryFilters : null,
                dataMode: hasQueryFilters ? 'filtered_by_query' : 'all_data'
              };
            }
            if (name === 'calculate_cash_flow') {
              const [mName, yStr] = (monthKey || '').split('-');
              const currentMonthDate = new Date(`${mName} 1, ${yStr}`);
              currentMonthDate.setMonth(currentMonthDate.getMonth() - 1);
              const prevYear = currentMonthDate.getFullYear();
              const prevMonthIndex = currentMonthDate.getMonth();
              const monthNames = ["january","february","march","april","may","june","july","august","september","october","november","december"];
              const prevMonthName = monthNames[prevMonthIndex];
              const prevMonthKey = `${prevMonthName}-${prevYear}`;
              let previousMonthlyData: any[] | undefined = allFinancialData[prevMonthKey];
              if (previousMonthlyData && hasQueryFilters) {
                const prevNetIncome = previousMonthlyData.find((x: any) => x.statement === 'Net Income');
                const prevRetainedEarnings = previousMonthlyData.find((x: any) => x.statement === 'Retained Earnings');
                previousMonthlyData = applyFiltersToData(previousMonthlyData, queryFilters);
                const prevNetIncomeAfter = previousMonthlyData.find((x: any) => x.statement === 'Net Income');
                const prevRetainedEarningsAfter = previousMonthlyData.find((x: any) => x.statement === 'Retained Earnings');
                if (prevNetIncome && !prevNetIncomeAfter) previousMonthlyData.push(prevNetIncome);
                if (prevRetainedEarnings && !prevRetainedEarningsAfter) previousMonthlyData.push(prevRetainedEarnings);
              }
              if (!previousMonthlyData || previousMonthlyData.length === 0) {
                return {
                  month: monthKey,
                  cashFlow: { error: `Calculation failed: Data for the previous month (${prevMonthKey}) is not available${hasQueryFilters ? ' with the specified filters' : ''}.` },
                  appliedFilters: hasQueryFilters ? queryFilters : null,
                  dataMode: hasQueryFilters ? 'filtered_by_query' : 'all_data'
                };
              }
              return {
                month: monthKey,
                cashFlow: calculateCashFlow(monthlyData, previousMonthlyData),
                appliedFilters: hasQueryFilters ? queryFilters : null,
                dataMode: hasQueryFilters ? 'filtered_by_query' : 'all_data'
              };
            }
            return { error: `Unknown function ${name}` };
          };

          for (let iteration = 0; iteration < MAX_TOOL_ITERATIONS; iteration++) {
            const data = await openaiSend(openaiMessages);
            const msg = data?.choices?.[0]?.message;
            const toolCalls = msg?.tool_calls || [];
            if (toolCalls.length === 0) {
              const txt = msg?.content || '';
              if (txt && txt.trim()) {
                response = txt.trim();
                console.log('✅ OpenAI tool-calling produced final text.');
              }
              break;
            }
            // Echo assistant message with tool_calls
            openaiMessages.push({
              role: 'assistant',
              content: msg?.content || '',
              tool_calls: toolCalls
            });
            // For each tool call, compute and append tool result
            for (const tc of toolCalls) {
              const fnName = tc?.function?.name;
              const rawArgs = (() => {
                try { return JSON.parse(tc?.function?.arguments || '{}'); } catch { return {}; }
              })();
              console.log(`🛠️ OpenAI tool call: ${fnName}`, rawArgs);
              const result = handleOpenAiToolCall(fnName, rawArgs);
              openaiMessages.push({
                role: 'tool',
                tool_call_id: tc?.id,
                content: JSON.stringify(result)
              });
            }
          }
        } catch (e: any) {
          console.log('⚠️ OpenAI tool-calling fallback error:', e?.message || e);
        }
      }

      // If still empty, return a graceful message instead of raw error
      if (!response || !response.trim()) {
        return NextResponse.json({
          success: false,
          error: "The AI service is temporarily busy. Please try again in a moment.",
          code: "PROVIDER_OVERLOADED",
        }, { status: 503 });
      }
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
      functionCalls: lastFunctionCallMetadata && lastFunctionCallMetadata.length > 0 ? lastFunctionCallMetadata : undefined,
      cacheInfo,
      dataAccess: 'full_supabase_access',
      analysisLevel: 'elite_cfo'
    });

  } catch (error: any) {
    // Overloaded provider fallback
    try {
      const overloaded =
        error?.status === 503 || (typeof error?.message === 'string' && error.message.includes('503 Service Unavailable'));
      if (overloaded) {
        console.log('⚠️ Provider overloaded detected in catch. Returning graceful 503.');
        return NextResponse.json(
          {
            success: false,
            error: "The AI service is temporarily busy. Please try again in a moment.",
            code: "PROVIDER_OVERLOADED",
          },
          { status: 503 }
        );
      }
    } catch (e) {
      console.log('⚠️ Error while handling overloaded fallback:', (e as Error).message);
    }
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
        details: error?.message || "Unknown error occurred"
      },
      { status: 500 }
    );
  }
}

// REMOVED: Demo data generation function - chatbot should only use real Supabase data