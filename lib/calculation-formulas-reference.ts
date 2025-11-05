/**
 * CALCULATION FORMULAS REFERENCE
 * 
 * This file documents the EXACT formulas used by the Analyze Page
 * (KPI Dashboard and Financial tabs) to calculate financial metrics.
 * 
 * DO NOT MODIFY THESE FORMULAS - they reflect the current analyze page logic.
 * The LLM uses this as a reference to ensure chatbot calculations match the UI.
 * 
 * Source Files:
 * - app/dashboard/componenets/kpi-dashboard.tsx
 * - utils/financialCalculations.ts
 * - app/dashboard/utils/profitabilityUtils.ts
 * - app/dashboard/utils/liquidityUtils.ts
 * - app/dashboard/utils/efficiencyUtils.ts
 */

/**
 * ============================================
 * DATA STRUCTURE & FILTERING RULES
 * ============================================
 * 
 * CRITICAL: Understanding how to filter data for each financial statement
 */

/**
 * FINANCIAL DATA STRUCTURE
 * 
 * Each data item in the financial data has these key fields:
 * - account_name: e.g., "Sales Revenue", "Checking Account"
 * - account_type: e.g., "Income", "Bank", "AcctPay" (CRITICAL for filtering)
 * - account_number: e.g., 4000, 1000
 * - balance: The monetary value (as string or number)
 * - statement: e.g., "Income Statement", "Balance Sheet", "Retained Earnings", "Net Income"
 * - department_name, class_name, location_name, subsidiary_name: Dimension filters
 */

/**
 * ACCOUNT TYPE CLASSIFICATIONS
 * 
 * This is THE MOST IMPORTANT mapping - defines which account types belong to which statement
 */
export const ACCOUNT_TYPE_TO_STATEMENT_MAPPING = {
  /**
   * INCOME STATEMENT ACCOUNT TYPES
   * These account types are used ONLY for Income Statement calculations
   */
  incomeStatement: {
    revenue: ["Income"],
    cogs: ["COGS"],
    expenses: ["Expense", "Other Expense"]
  },

  /**
   * BALANCE SHEET ACCOUNT TYPES
   * These account types are used ONLY for Balance Sheet calculations
   */
  balanceSheet: {
    currentAssets: ["Bank", "AcctRec", "OthCurrAsset", "INV", "WIP"],
    nonCurrentAssets: ["FixedAsset", "IA", "ONCA", "OthAsset"],
    currentLiabilities: ["AcctPay", "CC", "CredCard", "OthCurrLiab", "DeferRevenue"],
    nonCurrentLiabilities: ["LongTermLiab"],
    equity: ["Equity"]
  },

  /**
   * CASH FLOW ACCOUNT TYPES
   * Cash flow uses Bank accounts to track changes over time
   */
  cashFlow: {
    cash: ["Bank"]
  }
};

/**
 * STATEMENT FIELD USAGE
 * 
 * In addition to account_type, items may have a `statement` field:
 * - "Income Statement" → Income statement data
 * - "Balance Sheet" → Balance sheet data  
 * - "Retained Earnings" → Special equity entry (include in Balance Sheet, exclude from ROE calculation)
 * - "Net Income" → Special summary entry (exclude from most calculations to avoid double-counting)
 */

/**
 * CRITICAL FILTERING RULES
 */
export const DATA_FILTERING_RULES = {
  /**
   * INCOME STATEMENT FILTERING
   * 
   * Rule: Include items where account_type is Income, COGS, or Expense
   * Exclude: Items with statement="Balance Sheet" or statement="Net Income"
   */
  incomeStatement: {
    include: (item: any) => {
      const accountType = item.account_type;
      const statement = item.statement;
      
      // Include Income, COGS, Expense accounts
      const isIncomeStatementType = 
        accountType?.toLowerCase().includes('income') ||
        accountType?.toLowerCase().includes('cogs') ||
        accountType?.toLowerCase().includes('expense');
      
      // But exclude if explicitly marked as Balance Sheet
      const isNotBalanceSheet = !statement || statement.toLowerCase() !== 'balance sheet';
      
      // Exclude Net Income summary records (to avoid double counting)
      const isNotNetIncome = !statement || !statement.toLowerCase().includes('net income');
      
      return isIncomeStatementType && isNotBalanceSheet && isNotNetIncome;
    },
    notes: "Filter by account_type (Income, COGS, Expense). Exclude Balance Sheet and Net Income entries."
  },

  /**
   * BALANCE SHEET FILTERING
   * 
   * Rule: Include items where statement="Balance Sheet" OR account_type is asset/liability/equity type
   * Special: Include "Retained Earnings" entries, exclude "Net Income" entries (to avoid double-counting)
   */
  balanceSheet: {
    include: (item: any) => {
      const accountType = item.account_type;
      const statement = item.statement;
      
      // Explicitly marked as Balance Sheet
      if (statement?.toLowerCase() === 'balance sheet') return true;
      
      // Retained Earnings (special equity entry)
      if (statement?.toLowerCase() === 'retained earnings') return true;
      
      // Asset types
      const assetTypes = ['Bank', 'AcctRec', 'OthCurrAsset', 'INV', 'WIP', 'FixedAsset', 'IA', 'ONCA', 'OthAsset', 'UBR'];
      if (assetTypes.includes(accountType)) return true;
      
      // Liability types
      const liabilityTypes = ['AcctPay', 'CC', 'CredCard', 'OthCurrLiab', 'DeferRevenue', 'LongTermLiab'];
      if (liabilityTypes.includes(accountType)) return true;
      
      // Equity types
      if (accountType === 'Equity') return true;
      
      // By account number (1xxx = assets, 2xxx = liabilities, 3xxx = equity)
      if (item.account_number) {
        const num = parseInt(item.account_number);
        if (num >= 1000 && num < 4000) return true;
      }
      
      // Exclude Net Income to avoid double-counting
      if (statement?.toLowerCase().includes('net income')) return false;
      
      return false;
    },
    notes: "Filter by statement='Balance Sheet' OR account_type (asset/liability/equity). Include Retained Earnings, exclude Net Income."
  },

  /**
   * CASH FLOW FILTERING
   * 
   * Rule: Include ONLY Bank accounts (account_type = "Bank")
   * Compare current period Bank balance vs previous period Bank balance
   */
  cashFlow: {
    include: (item: any) => {
      return item.account_type === 'Bank';
    },
    notes: "Filter ONLY Bank accounts. Calculate change over time periods."
  }
};

/**
 * ============================================
 * INCOME STATEMENT CALCULATIONS
 * ============================================
 * 
 * DATA SOURCE: Items where account_type is Income, COGS, or Expense
 * EXCLUDE: Items with statement="Balance Sheet" or statement="Net Income"
 */
export const INCOME_STATEMENT_FORMULAS = {
  /**
   * Revenue Calculation
   * Formula: Math.abs(sum of all items where account_type = 'Income')
   * Source: utils/financialCalculations.ts - calculateTotalIncomeBalance()
   * Note: Always return as POSITIVE value using Math.abs()
   */
  revenue: {
    formula: "Math.abs(calculateTotalIncomeBalance(items))",
    implementation: `
      // Filter items where account_type === 'Income'
      const incomeItems = items.filter(item => item.account_type === 'Income');
      // Sum all balances (which are stored as negative in DB)
      const sum = incomeItems.reduce((acc, item) => acc + parseFloat(item.balance || 0), 0);
      // Return absolute value to make it positive
      return Math.abs(sum);
    `,
    notes: "Revenue is stored as NEGATIVE in database but should be presented as POSITIVE"
  },

  /**
   * Cost of Goods Sold (COGS) Calculation
   * Formula: Math.abs(sum of all items where account_type = 'COGS')
   * Source: utils/financialCalculations.ts - calculateTotalCOGSBalance()
   */
  cogs: {
    formula: "Math.abs(calculateTotalCOGSBalance(items))",
    implementation: `
      const cogsItems = items.filter(item => item.account_type === 'COGS');
      const sum = cogsItems.reduce((acc, item) => acc + parseFloat(item.balance || 0), 0);
      return Math.abs(sum);
    `,
    notes: "COGS should be presented as POSITIVE expense value"
  },

  /**
   * Operating Expenses Calculation
   * Formula: Math.abs(sum of all items where account_type = 'Expense')
   * Source: utils/financialCalculations.ts - calculateTotalExpenseBalance()
   */
  expenses: {
    formula: "Math.abs(calculateTotalExpenseBalance(items))",
    implementation: `
      const expenseItems = items.filter(item => item.account_type === 'Expense');
      const sum = expenseItems.reduce((acc, item) => acc + parseFloat(item.balance || 0), 0);
      return Math.abs(sum);
    `,
    notes: "Operating expenses should be presented as POSITIVE"
  },

  /**
   * Gross Profit Calculation
   * Formula: Revenue - COGS
   * Source: kpi-dashboard.tsx line 312
   */
  grossProfit: {
    formula: "revenue - cogs",
    implementation: `
      const revenue = Math.abs(calculateTotalIncomeBalance(items));
      const cogs = Math.abs(calculateTotalCOGSBalance(items));
      return revenue - cogs;
    `,
    notes: "Simple subtraction after both values are made positive"
  },

  /**
   * Gross Profit Margin Calculation
   * Formula: (Gross Profit / Revenue) * 100
   * Source: kpi-dashboard.tsx line 315
   */
  grossProfitMargin: {
    formula: "(grossProfit / revenue) * 100",
    implementation: `
      const grossProfit = revenue - cogs;
      return revenue !== 0 ? (grossProfit / revenue) * 100 : 0;
    `,
    unit: "percentage",
    notes: "Expressed as percentage, handle division by zero"
  },

  /**
   * Operating Income Calculation
   * Formula: Gross Profit - Operating Expenses
   * Source: kpi-dashboard.tsx line 318
   */
  operatingIncome: {
    formula: "grossProfit - expenses",
    implementation: `
      const grossProfit = revenue - cogs;
      const expenses = Math.abs(calculateTotalExpenseBalance(items));
      return grossProfit - expenses;
    `,
    notes: "Also called Operating Profit"
  },

  /**
   * Operating Profit Margin Calculation
   * Formula: (Operating Income / Revenue) * 100
   * Source: kpi-dashboard.tsx line 321-322
   */
  operatingProfitMargin: {
    formula: "(operatingIncome / revenue) * 100",
    implementation: `
      const operatingIncome = grossProfit - expenses;
      return revenue !== 0 ? (operatingIncome / revenue) * 100 : 0;
    `,
    unit: "percentage"
  },

  /**
   * Net Income Calculation (Simplified)
   * Formula: Operating Income (simplified - no other income/expenses/tax)
   * Source: kpi-dashboard.tsx line 326
   * IMPORTANT: This is a SIMPLIFIED version used in analyze page
   */
  netIncome: {
    formula: "operatingIncome",
    implementation: `
      // Simplified version - analyze page uses this
      const netIncome = operatingIncome;
      return netIncome;
    `,
    notes: "CRITICAL: Analyze page uses simplified version (= operating income). Does NOT include other income, other expenses, or taxes in the calculation."
  },

  /**
   * Net Income Margin Calculation
   * Formula: (Net Income / Revenue) * 100
   * Source: kpi-dashboard.tsx line 329
   */
  netIncomeMargin: {
    formula: "(netIncome / revenue) * 100",
    implementation: `
      const netIncome = operatingIncome; // Simplified
      return revenue !== 0 ? (netIncome / revenue) * 100 : 0;
    `,
    unit: "percentage"
  }
};

/**
 * ============================================
 * BALANCE SHEET CALCULATIONS
 * ============================================
 */
export const BALANCE_SHEET_FORMULAS = {
  /**
   * Current Assets Calculation
   * Formula: Sum of all current asset accounts
   * Source: calculateLiquidityMetrics()
   */
  currentAssets: {
    formula: "Sum of Bank + Accounts Receivable + Other Current Assets",
    accountTypes: ["Bank", "AcctRec", "OthCurrAsset", "Inventory"],
    implementation: `
      const currentAssetTypes = ['Bank', 'AcctRec', 'OthCurrAsset', 'Inventory'];
      const currentAssetItems = items.filter(item => 
        currentAssetTypes.includes(item.account_type) ||
        (item.account_number && item.account_number >= 1000 && item.account_number < 2000)
      );
      return currentAssetItems.reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);
    `,
    notes: "All values should be positive"
  },

  /**
   * Current Liabilities Calculation
   * Formula: Sum of all current liability accounts
   */
  currentLiabilities: {
    formula: "Sum of Accounts Payable + Credit Cards + Other Current Liabilities",
    accountTypes: ["AcctPay", "CredCard", "OthCurrLiab", "DeferRevenue"],
    implementation: `
      const currentLiabTypes = ['AcctPay', 'CredCard', 'OthCurrLiab', 'DeferRevenue'];
      const currentLiabItems = items.filter(item => currentLiabTypes.includes(item.account_type));
      return currentLiabItems.reduce((sum, item) => sum + Math.abs(parseFloat(item.balance || 0)), 0);
    `,
    notes: "Take absolute value to get positive amounts"
  },

  /**
   * Total Assets Calculation
   * Formula: Current Assets + Non-Current Assets
   */
  totalAssets: {
    formula: "currentAssets + nonCurrentAssets",
    implementation: `
      const allAssetTypes = ['Bank', 'AcctRec', 'OthCurrAsset', 'FixedAsset', 'OthAsset'];
      const assetItems = items.filter(item => 
        allAssetTypes.includes(item.account_type) ||
        (item.account_number && item.account_number >= 1000 && item.account_number < 3000)
      );
      return assetItems.reduce((sum, item) => sum + parseFloat(item.balance || 0), 0);
    `
  },

  /**
   * Total Liabilities Calculation
   * Formula: Current Liabilities + Non-Current Liabilities
   */
  totalLiabilities: {
    formula: "currentLiabilities + nonCurrentLiabilities",
    implementation: `
      const liabilityTypes = ['AcctPay', 'CredCard', 'OthCurrLiab', 'LongTermLiab'];
      const liabilityItems = items.filter(item => liabilityTypes.includes(item.account_type));
      return liabilityItems.reduce((sum, item) => sum + parseFloat(item.balance || 0), 0);
    `
  },

  /**
   * Equity Calculation
   * Formula: Total Assets - Total Liabilities
   */
  equity: {
    formula: "totalAssets - totalLiabilities",
    implementation: `
      const equity = totalAssets - totalLiabilities;
      return equity;
    `,
    notes: "Can be negative if liabilities exceed assets"
  }
};

/**
 * ============================================
 * KPI TO DATA SOURCE MAPPING
 * ============================================
 * 
 * CRITICAL: This defines which KPIs use which data sources
 * The LLM MUST understand this to calculate correctly
 */
export const KPI_DATA_SOURCE_MAPPING = {
  /**
   * PROFITABILITY KPIs
   * Data Source: Income Statement items (account_type: Income, COGS, Expense)
   */
  profitability: {
    dataSource: "Income Statement",
    accountTypes: ["Income", "COGS", "Expense"],
    filtering: "Use DATA_FILTERING_RULES.incomeStatement",
    kpis: [
      {
        name: "Revenue",
        accountTypes: ["Income"],
        calculation: "Sum of all Income accounts with Math.abs()"
      },
      {
        name: "Gross Profit",
        accountTypes: ["Income", "COGS"],
        calculation: "Revenue - COGS"
      },
      {
        name: "Gross Profit Margin (%)",
        accountTypes: ["Income", "COGS"],
        calculation: "(Gross Profit / Revenue) × 100"
      },
      {
        name: "Operating Income",
        accountTypes: ["Income", "COGS", "Expense"],
        calculation: "Revenue - COGS - Expenses"
      },
      {
        name: "Operating Profit Margin (%)",
        accountTypes: ["Income", "COGS", "Expense"],
        calculation: "(Operating Income / Revenue) × 100"
      },
      {
        name: "Net Income",
        accountTypes: ["Income", "COGS", "Expense"],
        calculation: "Operating Income (simplified, no other income/expenses/taxes)"
      },
      {
        name: "Net Income Margin (%)",
        accountTypes: ["Income", "COGS", "Expense"],
        calculation: "(Net Income / Revenue) × 100"
      }
    ]
  },

  /**
   * LIQUIDITY KPIs
   * Data Source: Balance Sheet items (asset and liability account types)
   */
  liquidity: {
    dataSource: "Balance Sheet",
    accountTypes: ["Bank", "AcctRec", "OthCurrAsset", "INV", "WIP", "AcctPay", "CC", "CredCard", "OthCurrLiab", "DeferRevenue"],
    filtering: "Use DATA_FILTERING_RULES.balanceSheet for assets/liabilities, then filter by specific types",
    kpis: [
      {
        name: "Cash on Hand",
        accountTypes: ["Bank", "any account with 'cash' in name"],
        calculation: "Sum of Bank accounts + cash-named asset accounts"
      },
      {
        name: "Cash Ratio",
        accountTypes: ["Bank", "AcctPay", "CC", "OthCurrLiab"],
        calculation: "Cash on Hand / Current Liabilities"
      },
      {
        name: "Current Ratio",
        accountTypes: ["Bank", "AcctRec", "OthCurrAsset", "INV", "WIP", "AcctPay", "CC", "OthCurrLiab"],
        calculation: "Current Assets / Current Liabilities"
      },
      {
        name: "Quick Ratio",
        accountTypes: ["Bank", "AcctRec", "AcctPay", "CC", "OthCurrLiab"],
        calculation: "(Cash + A/R) / Current Liabilities"
      }
    ]
  },

  /**
   * EFFICIENCY KPIs
   * Data Source: Combined - Income Statement for revenue/income + Balance Sheet for assets/equity
   */
  efficiency: {
    dataSource: "Income Statement + Balance Sheet",
    accountTypes: {
      incomeStatement: ["Income", "COGS", "Expense"],
      balanceSheet: ["all asset types", "Equity"]
    },
    filtering: "Use both DATA_FILTERING_RULES.incomeStatement and DATA_FILTERING_RULES.balanceSheet",
    kpis: [
      {
        name: "Asset Turnover",
        accountTypes: ["Income (from IS)", "all assets (from BS)"],
        calculation: "(Revenue × 12) / Total Assets"
      },
      {
        name: "Return on Equity (ROE)",
        accountTypes: ["Income, COGS, Expense (from IS)", "Equity (from BS, excluding Net Income)"],
        calculation: "(Net Income / Opening Equity) × 100"
      }
    ]
  },

  /**
   * CASH FLOW KPIs
   * Data Source: Bank accounts only, compared across periods
   */
  cashFlow: {
    dataSource: "Cash Flow (Bank accounts)",
    accountTypes: ["Bank"],
    filtering: "Use DATA_FILTERING_RULES.cashFlow - ONLY Bank accounts",
    kpis: [
      {
        name: "Net Cash Flow",
        accountTypes: ["Bank"],
        calculation: "Current period Bank balance - Previous period Bank balance"
      }
    ]
  },

  /**
   * GROWTH KPIs
   * Data Source: Income Statement (revenue), compared across periods
   */
  growth: {
    dataSource: "Income Statement (revenue comparison)",
    accountTypes: ["Income"],
    filtering: "Use DATA_FILTERING_RULES.incomeStatement, focus on Income accounts",
    kpis: [
      {
        name: "Revenue",
        accountTypes: ["Income"],
        calculation: "Sum of all Income accounts with Math.abs()"
      },
      {
        name: "Revenue Growth (%)",
        accountTypes: ["Income"],
        calculation: "((Current Revenue - Previous Revenue) / Previous Revenue) × 100"
      }
    ]
  }
};

/**
 * ============================================
 * STEP-BY-STEP CALCULATION GUIDE FOR LLM
 * ============================================
 */
export const CALCULATION_WORKFLOW_EXAMPLES = {
  /**
   * Example 1: Calculating Gross Profit
   */
  grossProfit: {
    step1: "Filter data for Income Statement",
    step1_code: `const incomeStatementItems = allData.filter(item => DATA_FILTERING_RULES.incomeStatement.include(item));`,
    step2: "Calculate Revenue",
    step2_code: `const revenue = Math.abs(incomeStatementItems.filter(i => i.account_type === 'Income').reduce((sum, i) => sum + parseFloat(i.balance), 0));`,
    step3: "Calculate COGS",
    step3_code: `const cogs = Math.abs(incomeStatementItems.filter(i => i.account_type === 'COGS').reduce((sum, i) => sum + parseFloat(i.balance), 0));`,
    step4: "Calculate Gross Profit",
    step4_code: `const grossProfit = revenue - cogs;`,
    result: "Gross Profit value"
  },

  /**
   * Example 2: Calculating Current Ratio
   */
  currentRatio: {
    step1: "Filter data for Balance Sheet",
    step1_code: `const balanceSheetItems = allData.filter(item => DATA_FILTERING_RULES.balanceSheet.include(item));`,
    step2: "Calculate Current Assets",
    step2_code: `const currentAssetTypes = ['Bank', 'AcctRec', 'OthCurrAsset', 'INV', 'WIP'];
const currentAssets = balanceSheetItems.filter(i => currentAssetTypes.includes(i.account_type)).reduce((sum, i) => sum + parseFloat(i.balance), 0);`,
    step3: "Calculate Current Liabilities",
    step3_code: `const currentLiabTypes = ['AcctPay', 'CC', 'CredCard', 'OthCurrLiab', 'DeferRevenue'];
const currentLiabilities = Math.abs(balanceSheetItems.filter(i => currentLiabTypes.includes(i.account_type)).reduce((sum, i) => sum + parseFloat(i.balance), 0));`,
    step4: "Calculate Current Ratio",
    step4_code: `const currentRatio = currentLiabilities !== 0 ? currentAssets / currentLiabilities : 0;`,
    result: "Current Ratio value (display as X.XX:1)"
  },

  /**
   * Example 3: Calculating Return on Equity
   */
  returnOnEquity: {
    step1: "Filter for Income Statement to get Net Income",
    step1_code: `const incomeStatementItems = allData.filter(item => DATA_FILTERING_RULES.incomeStatement.include(item));`,
    step2: "Calculate Net Income",
    step2_code: `const revenue = Math.abs(incomeStatementItems.filter(i => i.account_type === 'Income').reduce((sum, i) => sum + parseFloat(i.balance), 0));
const cogs = Math.abs(incomeStatementItems.filter(i => i.account_type === 'COGS').reduce((sum, i) => sum + parseFloat(i.balance), 0));
const expenses = Math.abs(incomeStatementItems.filter(i => i.account_type === 'Expense').reduce((sum, i) => sum + parseFloat(i.balance), 0));
const netIncome = revenue - cogs - expenses; // Simplified`,
    step3: "Filter for Balance Sheet to get Equity",
    step3_code: `const balanceSheetItems = allData.filter(item => DATA_FILTERING_RULES.balanceSheet.include(item));`,
    step4: "Calculate Opening Equity (EXCLUDE Net Income entries)",
    step4_code: `const equityItems = balanceSheetItems.filter(i => 
  (i.account_type === 'Equity' || i.statement === 'Retained Earnings') && 
  !i.statement?.toLowerCase().includes('net income')
);
const openingEquity = Math.abs(equityItems.reduce((sum, i) => sum + parseFloat(i.balance), 0));`,
    step5: "Calculate ROE",
    step5_code: `const roe = openingEquity !== 0 ? (netIncome / openingEquity) * 100 : 0;`,
    result: "ROE percentage"
  }
};

/**
 * ============================================
 * LIQUIDITY RATIOS (KPI Dashboard)
 * ============================================
 */
export const LIQUIDITY_FORMULAS = {
  /**
   * Current Ratio
   * Formula: Current Assets / Current Liabilities
   * Source: calculateLiquidityMetrics()
   * Interpretation: > 1 is good, < 1 means potential liquidity issues
   */
  currentRatio: {
    formula: "currentAssets / currentLiabilities",
    implementation: `
      const currentAssets = calculateCurrentAssets(items);
      const currentLiabilities = calculateCurrentLiabilities(items);
      return currentLiabilities !== 0 ? currentAssets / currentLiabilities : 0;
    `,
    unit: "ratio",
    target: "> 1.0",
    notes: "Measures ability to pay short-term obligations"
  },

  /**
   * Quick Ratio (Acid Test)
   * Formula: (Current Assets - Inventory) / Current Liabilities
   */
  quickRatio: {
    formula: "(currentAssets - inventory) / currentLiabilities",
    implementation: `
      const currentAssets = calculateCurrentAssets(items);
      const inventory = Math.abs(calculateInventoryBalance(items));
      const currentLiabilities = calculateCurrentLiabilities(items);
      return currentLiabilities !== 0 ? (currentAssets - inventory) / currentLiabilities : 0;
    `,
    unit: "ratio",
    target: "> 0.5"
  },

  /**
   * Working Capital
   * Formula: Current Assets - Current Liabilities
   */
  workingCapital: {
    formula: "currentAssets - currentLiabilities",
    implementation: `
      const currentAssets = calculateCurrentAssets(items);
      const currentLiabilities = calculateCurrentLiabilities(items);
      return currentAssets - currentLiabilities;
    `,
    unit: "currency",
    notes: "Positive value indicates financial health"
  },

  /**
   * Cash on Hand (Cash Balance)
   * Formula: Sum of all Bank accounts + any asset accounts with 'cash' in name
   * Source: calculateTotalCashBalance() in liquidityUtils.ts lines 15-33
   * Used in: KPI Dashboard - Liquidity section
   */
  cashOnHand: {
    formula: "bankAccounts + additionalCashAccounts",
    implementation: `
      // Bank accounts (account_type === 'Bank')
      const bankBalance = items
        .filter(item => item.account_type === 'Bank')
        .reduce((sum, item) => sum + parseFloat(item.balance || '0'), 0);
      
      // Additional cash accounts (account_number starts with 1, name includes 'cash')
      const additionalCash = items
        .filter(item => 
          item.account_type !== 'Bank' &&
          item.account_number?.toString().startsWith('1') &&
          item.account_name?.toLowerCase().includes('cash')
        )
        .reduce((sum, item) => sum + parseFloat(item.balance || '0'), 0);
      
      return bankBalance + additionalCash;
    `,
    unit: "currency",
    notes: "Total liquid cash available. Should be positive for healthy operations. Includes Bank accounts PLUS any asset accounts with 'cash' in the name."
  },

  /**
   * Cash Ratio
   * Formula: Cash Balance / Current Liabilities
   * Source: calculateLiquidityMetrics() in liquidityUtils.ts line 148
   * Used in: KPI Dashboard - Liquidity section
   */
  cashRatio: {
    formula: "cashBalance / currentLiabilities",
    implementation: `
      // Calculate total cash (bank accounts + accounts with 'cash' in name)
      const cashBalance = calculateTotalCashBalance(items);
      const currentLiabilities = Math.abs(calculateTotalCurrentLiabilities(items));
      const safeLiabilities = currentLiabilities !== 0 ? currentLiabilities : 1;
      return cashBalance / safeLiabilities;
    `,
    unit: "ratio",
    target: "> 0.5",
    notes: "Measures ability to pay off current liabilities with cash only. Displayed as X.XX:1 format. Higher is better."
  }
};

/**
 * ============================================
 * EFFICIENCY RATIOS (KPI Dashboard)
 * ============================================
 */
export const EFFICIENCY_FORMULAS = {
  /**
   * Asset Turnover Ratio
   * Formula: Revenue / Average Total Assets
   */
  assetTurnover: {
    formula: "revenue / averageTotalAssets",
    implementation: `
      const revenue = Math.abs(calculateTotalIncomeBalance(items));
      const totalAssets = calculateTotalAssets(items);
      return totalAssets !== 0 ? revenue / totalAssets : 0;
    `,
    unit: "ratio",
    notes: "Higher is better - indicates efficient use of assets"
  },

  /**
   * Return on Assets (ROA)
   * Formula: (Net Income / Total Assets) * 100
   */
  returnOnAssets: {
    formula: "(netIncome / totalAssets) * 100",
    implementation: `
      const netIncome = calculateNetIncome(items);
      const totalAssets = calculateTotalAssets(items);
      return totalAssets !== 0 ? (netIncome / totalAssets) * 100 : 0;
    `,
    unit: "percentage"
  },

  /**
   * Return on Equity (ROE)
   * Formula: (Net Income / Equity) * 100
   */
  returnOnEquity: {
    formula: "(netIncome / equity) * 100",
    implementation: `
      const netIncome = calculateNetIncome(items);
      const equity = calculateEquity(items);
      return equity !== 0 ? (netIncome / equity) * 100 : 0;
    `,
    unit: "percentage"
  }
};

/**
 * ============================================
 * GROWTH METRICS (KPI Dashboard)
 * ============================================
 */
export const GROWTH_FORMULAS = {
  /**
   * Revenue (Current Period)
   * Formula: Math.abs(sum of all Income accounts)
   * Source: calculateRevenue() in growthUtils.ts lines 25-38
   * Note: Same as Profitability Revenue, but used for growth comparisons
   */
  revenue: {
    formula: "Math.abs(sum of Income accounts)",
    implementation: `
      const incomeEntries = items.filter(entry => 
        entry.account_type?.toLowerCase?.().includes('income')
      );
      const totalRevenue = Math.abs(incomeEntries.reduce((sum, entry) => {
        const balance = parseFloat(entry.balance);
        return sum + balance;
      }, 0));
      return totalRevenue;
    `,
    unit: "currency",
    notes: "Current period revenue, always displayed as positive value"
  },

  /**
   * Revenue Growth
   * Formula: ((Current Revenue - Previous Revenue) / Previous Revenue) * 100
   * Source: calculateGrowthMetrics() in growthUtils.ts lines 52-58
   * Used in: KPI Dashboard - Growth section
   */
  revenueGrowth: {
    formula: "((currentRevenue - previousRevenue) / previousRevenue) * 100",
    implementation: `
      // Calculate current period revenue
      const currentRevenue = calculateRevenue(currentPeriodData);
      
      // Calculate previous period revenue
      const previousRevenue = previousPeriodData.length > 0 ? calculateRevenue(previousPeriodData) : 0;
      
      // Calculate revenue growth
      let revenueGrowth = 0;
      if (previousPeriodData.length > 0 && previousRevenue > 0) {
        revenueGrowth = ((currentRevenue - previousRevenue) / previousRevenue) * 100;
      } else {
        // For first month or no previous data, growth is 0%
        revenueGrowth = 0;
      }
      
      return revenueGrowth;
    `,
    unit: "percentage",
    notes: "Percentage change from previous period. Positive = growth, Negative = decline. Returns 0% if no previous period data exists."
  }
};

/**
 * ============================================
 * CASH FLOW CALCULATIONS
 * ============================================
 */
export const CASH_FLOW_FORMULAS = {
  /**
   * Net Cash Flow
   * Formula: Closing Cash Balance - Opening Cash Balance
   * Source: calculateNetCashFlow()
   */
  netCashFlow: {
    formula: "closingBalance - openingBalance",
    implementation: `
      const currentCash = Math.abs(calculateTotalBankAccountBalance(currentPeriodItems));
      const previousCash = Math.abs(calculateTotalBankAccountBalance(previousPeriodItems));
      return currentCash - previousCash;
    `,
    unit: "currency",
    notes: "Positive = cash increased, Negative = cash decreased"
  },

  /**
   * Operating Cash Flow (Simplified)
   * Formula: Net Income + Depreciation - Change in Working Capital
   */
  operatingCashFlow: {
    formula: "netIncome + depreciation - changeInWorkingCapital",
    notes: "Simplified version used in analyze page"
  }
};

/**
 * ============================================
 * HELPER FUNCTION REFERENCE
 * ============================================
 */
export const HELPER_FUNCTIONS = {
  /**
   * Calculate Total Income Balance
   * Source: utils/financialCalculations.ts
   */
  calculateTotalIncomeBalance: {
    logic: "Filter items where account_type === 'Income', sum balances, return Math.abs(sum)",
    returns: "positive number"
  },

  /**
   * Calculate Total COGS Balance
   * Source: utils/financialCalculations.ts
   */
  calculateTotalCOGSBalance: {
    logic: "Filter items where account_type === 'COGS', sum balances, return Math.abs(sum)",
    returns: "positive number"
  },

  /**
   * Calculate Total Expense Balance
   * Source: utils/financialCalculations.ts
   */
  calculateTotalExpenseBalance: {
    logic: "Filter items where account_type === 'Expense', sum balances, return Math.abs(sum)",
    returns: "positive number"
  },

  /**
   * Calculate Total Bank Account Balance
   * Source: utils/financialCalculations.ts
   */
  calculateTotalBankAccountBalance: {
    logic: "Filter items where account_type === 'Bank', sum balances, return Math.abs(sum)",
    returns: "positive number"
  }
};

/**
 * ============================================
 * DISPLAY SIGN CONVENTIONS (CRITICAL!)
 * ============================================
 * 
 * How to PRESENT values to users (matches Analyze Page display)
 * This is SEPARATE from calculation logic - it's about PRESENTATION
 */
export const DISPLAY_SIGN_CONVENTIONS = {
  /**
   * INCOME STATEMENT DISPLAY
   */
  incomeStatement: {
    revenue: {
      display: "POSITIVE",
      example: "$2,441,391.16 (not -$2,441,391.16)",
      rule: "Always show as positive, even though stored as negative in DB"
    },
    cogs: {
      display: "POSITIVE",
      example: "$856,486.91 (shown as expense amount)",
      rule: "Show as positive expense amount"
    },
    expenses: {
      display: "POSITIVE", 
      example: "$123,456.78 (shown as expense amount)",
      rule: "Show as positive expense amount"
    },
    grossProfit: {
      display: "Can be positive or negative",
      example: "$1,584,904.25 or -$50,000",
      rule: "Show actual calculated value with sign"
    },
    operatingIncome: {
      display: "Can be positive or negative",
      example: "$245,678.90 or -$10,000",
      rule: "Show actual calculated value with sign"
    },
    netIncome: {
      display: "Can be positive or negative",
      example: "$150,000 or -$25,000",
      rule: "Show actual calculated value with sign"
    }
  },

  /**
   * BALANCE SHEET DISPLAY (CRITICAL!)
   */
  balanceSheet: {
    assets: {
      display: "POSITIVE",
      example: "Current Assets: $9,666,086.21",
      rule: "Always show assets as positive"
    },
    liabilities: {
      display: "NEGATIVE",
      example: "Current Liabilities: -$3,585,533.97 (NOT $3,585,533.97)",
      rule: "⚠️ CRITICAL: Always show liabilities as NEGATIVE when presenting to users. This matches Analyze Page convention.",
      internalCalculation: "Use Math.abs() for ratio calculations internally",
      presentation: "Add negative sign (-) when displaying to users",
      specificExamples: {
        currentLiabilities: "-$3,585,533.97",
        accountsPayable: "-$1,234,567.89",
        creditCards: "-$56,789.00"
      }
    },
    equity: {
      display: "Can be positive or negative",
      example: "$6,080,552.24 or -$500,000",
      rule: "Show actual value (positive if assets > liabilities, negative if liabilities > assets)"
    }
  },

  /**
   * RATIOS AND PERCENTAGES DISPLAY
   */
  ratios: {
    currentRatio: {
      display: "Always positive",
      format: "X.XX:1",
      example: "2.70:1",
      rule: "Show ratio value, no negative sign"
    },
    quickRatio: {
      display: "Always positive",
      format: "X.XX:1",
      example: "1.85:1",
      rule: "Show ratio value, no negative sign"
    },
    cashRatio: {
      display: "Always positive",
      format: "X.XX:1",
      example: "0.95:1",
      rule: "Show ratio value, no negative sign"
    },
    percentages: {
      display: "Can be positive or negative",
      format: "X.X%",
      example: "25.3% or -5.2%",
      rule: "Show sign for negative percentages"
    }
  },

  /**
   * KEY PRINCIPLE
   */
  principle: {
    calculation: "Use Math.abs() internally for calculations to ensure correct math",
    presentation: "Apply appropriate sign conventions when displaying to users",
    critical: "Liabilities MUST be shown as NEGATIVE to match Analyze Page",
    userCommunication: "NEVER explain sign conversion or absolute value logic to users - this is internal implementation detail",
    forbiddenPhrases: [
      "absolute value used for ratio calculation",
      "absolute value of current liabilities", 
      "sign convention",
      "accounting convention for negative values",
      "we use Math.abs()",
      "converted to absolute value"
    ],
    correctExplanation: "When explaining calculations, use natural language without exposing internal logic. Example: 'Current Ratio = 9,666,086.21 / 3,585,533.97 = 2.70:1' (not 'absolute value of...')"
  }
};

/**
 * ============================================
 * CRITICAL NOTES FOR LLM
 * ============================================
 */
export const CALCULATION_RULES = {
  signHandling: {
    rule: "ALWAYS use Math.abs() when calculating revenue, COGS, and expenses",
    reason: "Database stores these as negative values due to accounting conventions",
    example: "Revenue in DB: -100000 → Display: $100,000 (positive)"
  },

  netIncomeSimplification: {
    rule: "Net Income = Operating Income (simplified version)",
    reason: "Analyze page uses simplified calculation without other income/expenses/taxes",
    critical: "DO NOT add other income, other expenses, or taxes to net income calculation"
  },

  divisionByZero: {
    rule: "Always check denominator !== 0 before division",
    example: "revenue !== 0 ? (profit / revenue) * 100 : 0"
  },

  percentageFormatting: {
    rule: "Multiply by 100 for percentage display",
    example: "Margin = (profit / revenue) * 100 → displays as 25.5%"
  },

  accountTypeMapping: {
    income: ["Income"],
    cogs: ["COGS"],
    expenses: ["Expense", "Other Expense"],
    currentAssets: ["Bank", "AcctRec", "OthCurrAsset", "Inventory"],
    currentLiabilities: ["AcctPay", "CredCard", "OthCurrLiab", "DeferRevenue"]
  }
};

/**
 * Get comprehensive formula documentation for specific calculation type
 * Includes formulas, filtering rules, data source mappings, and workflow examples
 */
export function getFormulaDocumentation(calculationType: string): any {
  const formulas: Record<string, any> = {
    'income_statement': INCOME_STATEMENT_FORMULAS,
    'balance_sheet': BALANCE_SHEET_FORMULAS,
    'liquidity': LIQUIDITY_FORMULAS,
    'efficiency': EFFICIENCY_FORMULAS,
    'cash_flow': CASH_FLOW_FORMULAS,
    'growth': GROWTH_FORMULAS
  };

  const selectedFormulas = formulas[calculationType];
  if (!selectedFormulas) return null;

  // Return comprehensive documentation including formulas + context
  return {
    formulas: selectedFormulas,
    
    // Include data filtering rules based on calculation type
    dataFilteringRules: calculationType === 'income_statement' ? DATA_FILTERING_RULES.incomeStatement :
                        calculationType === 'balance_sheet' ? DATA_FILTERING_RULES.balanceSheet :
                        calculationType === 'cash_flow' ? DATA_FILTERING_RULES.cashFlow :
                        DATA_FILTERING_RULES,
    
    // Include KPI to data source mapping
    kpiDataSourceMapping: calculationType === 'income_statement' ? KPI_DATA_SOURCE_MAPPING.profitability :
                          calculationType === 'liquidity' ? KPI_DATA_SOURCE_MAPPING.liquidity :
                          calculationType === 'efficiency' ? KPI_DATA_SOURCE_MAPPING.efficiency :
                          calculationType === 'cash_flow' ? KPI_DATA_SOURCE_MAPPING.cashFlow :
                          calculationType === 'growth' ? KPI_DATA_SOURCE_MAPPING.growth :
                          KPI_DATA_SOURCE_MAPPING,
    
    // Include account type classifications
    accountTypeMapping: ACCOUNT_TYPE_TO_STATEMENT_MAPPING,
    
    // Include relevant workflow examples
    workflowExamples: calculationType === 'income_statement' ? CALCULATION_WORKFLOW_EXAMPLES.grossProfit :
                      calculationType === 'liquidity' ? CALCULATION_WORKFLOW_EXAMPLES.currentRatio :
                      calculationType === 'efficiency' ? CALCULATION_WORKFLOW_EXAMPLES.returnOnEquity :
                      CALCULATION_WORKFLOW_EXAMPLES
  };
}

/**
 * Get all critical calculation rules, filtering rules, display conventions, and mappings
 */
export function getCalculationRules(): any {
  return {
    displaySignConventions: DISPLAY_SIGN_CONVENTIONS,
    calculationRules: CALCULATION_RULES,
    dataFilteringRules: DATA_FILTERING_RULES,
    accountTypeMapping: ACCOUNT_TYPE_TO_STATEMENT_MAPPING,
    kpiDataSourceMapping: KPI_DATA_SOURCE_MAPPING,
    workflowExamples: CALCULATION_WORKFLOW_EXAMPLES
  };
}

