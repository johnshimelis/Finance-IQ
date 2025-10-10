export interface DemoFinancialData {
  id: string;
  user_id: string;
  company_name: string;
  date_range: string;
  start_date: string;
  end_date: string;
  last_updated: string;
  financial_data: Record<string, any[]>;
  accounts: any[];
}

// Account classifications for demo data
export const getDemoClassificationsData = () => {
  return {
    preferences: {
      mappings: {
        Income: "Revenue",
        COGS: "Cost of Sales",
        Expense: "Operating Expenses",
      },
    },
  };
};

const generateDynamicFinancialData = () => {
  const currentDate = new Date();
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

  const financialData: Record<string, any[]> = {};

  // Generate last 12 months of historical data + 6 months of forecast data
  for (let i = 11; i >= -6; i--) {
    const date = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth() - i,
      1
    );
    const monthName = monthNames[date.getMonth()];
    const year = date.getFullYear();
    const key = `${monthName}-${year}`;
    const isHistorical = i >= 0; // Last 12 months are historical, next 6 are forecast

    // Generate realistic financial data for each month with growth
    const monthIndex = 11 - i; // 0 is oldest, 17 is furthest future
    const growthFactor = 1 + monthIndex * 0.02; // 2% monthly growth
    const seasonalFactor = 1 + Math.sin(monthIndex / 2) * 0.1; // Seasonal variance

    // Revenue accounts
    const productSales =
      500000 * growthFactor * seasonalFactor + Math.random() * 30000;
    const serviceRevenue = 350000 * growthFactor + Math.random() * 25000;
    const subscriptionRevenue = 180000 * growthFactor + Math.random() * 10000;
    const totalRevenue = productSales + serviceRevenue + subscriptionRevenue;

    // COGS accounts
    const materials = productSales * (0.25 + Math.random() * 0.05);
    const directLabor = productSales * (0.12 + Math.random() * 0.03);
    const manufacturing = productSales * (0.08 + Math.random() * 0.02);
    const totalCOGS = materials + directLabor + manufacturing;

    // Operating expenses
    const salaries = 180000 * growthFactor * 0.7 + Math.random() * 10000;
    const benefits = salaries * 0.25;
    const rent = 35000 + Math.random() * 2000;
    const utilities = 8000 + Math.random() * 1000;
    const marketing = 45000 * seasonalFactor + Math.random() * 8000;
    const professional = 15000 + Math.random() * 3000;
    const travel = 12000 + Math.random() * 4000;
    const marketingEvents = 8000 + Math.random() * 3000;
    const depreciation = 18000;
    const insurance = 6000 + Math.random() * 500;
    const totalExpenses =
      salaries +
      benefits +
      rent +
      utilities +
      marketing +
      professional +
      travel +
      marketingEvents +
      depreciation +
      insurance;

    // Other income/expenses
    const interestIncome = 2500 + Math.random() * 500;
    const interestExpense = 4200 + Math.random() * 300;
    const taxExpense =
      (totalRevenue -
        totalCOGS -
        totalExpenses +
        interestIncome -
        interestExpense) *
      0.21;

    // Balance sheet accounts with cumulative growth
    const cumulativeFactor = 1 + monthIndex * 0.015;
    const checking = 450000 * cumulativeFactor + Math.random() * 50000;
    const checkingSub2 = 320000 * cumulativeFactor + Math.random() * 30000;
    const savings = 280000 * cumulativeFactor;
    const accountsReceivable = totalRevenue * 0.35; // 35 days AR
    const otherReceivables = totalRevenue * 0.15;
    const inventory = materials * 1.8; // 1.8 months of inventory
    const prepaidExpenses = 45000 + monthIndex * 500;
    const fixedAssets = 850000 + monthIndex * 5000;
    const accumulatedDepreciation = -(monthIndex * 18000);

    const accountsPayable = (totalCOGS + totalExpenses) * 0.25; // 30 days AP
    const accruedExpenses = totalExpenses * 0.2;
    const accruedPayroll = salaries * 0.4;
    const deferredRevenue = subscriptionRevenue * 0.5;
    const longTermDebt = 500000 - monthIndex * 2000; // Paying down debt

    const retainedEarnings =
      totalRevenue -
      totalCOGS -
      totalExpenses +
      interestIncome -
      interestExpense -
      taxExpense;

    financialData[key] = [
      // INCOME STATEMENT
      // Revenue
      {
        links: [],
        balance: (-productSales).toFixed(2),
        statement: "Income Statement",
        account_name: "Product Sales",
        account_type: "Income",
        account_number: "4100",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: (-serviceRevenue).toFixed(2),
        statement: "Income Statement",
        account_name: "Service Revenue",
        account_type: "Income",
        account_number: "4200",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: (-subscriptionRevenue).toFixed(2),
        statement: "Income Statement",
        account_name: "Subscription Revenue",
        account_type: "Income",
        account_number: "4300",
        is_historical: isHistorical,
      },
      // COGS
      {
        links: [],
        balance: materials.toFixed(2),
        statement: "Income Statement",
        account_name: "Materials and Supplies",
        account_type: "COGS",
        account_number: "5100",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: directLabor.toFixed(2),
        statement: "Income Statement",
        account_name: "Direct Labor",
        account_type: "COGS",
        account_number: "5200",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: manufacturing.toFixed(2),
        statement: "Income Statement",
        account_name: "Manufacturing Overhead",
        account_type: "COGS",
        account_number: "5300",
        is_historical: isHistorical,
      },
      // Operating Expenses
      {
        links: [],
        balance: salaries.toFixed(2),
        statement: "Income Statement",
        account_name: "Salaries and Wages",
        account_type: "Expense",
        account_number: "6100",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: benefits.toFixed(2),
        statement: "Income Statement",
        account_name: "Employee Benefits",
        account_type: "Expense",
        account_number: "6200",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: rent.toFixed(2),
        statement: "Income Statement",
        account_name: "Rent Expense",
        account_type: "Expense",
        account_number: "6300",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: utilities.toFixed(2),
        statement: "Income Statement",
        account_name: "Utilities",
        account_type: "Expense",
        account_number: "6400",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: marketing.toFixed(2),
        statement: "Income Statement",
        account_name: "Marketing and Advertising",
        account_type: "Expense",
        account_number: "6500",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: professional.toFixed(2),
        statement: "Income Statement",
        account_name: "Professional Fees",
        account_type: "Expense",
        account_number: "6600",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: travel.toFixed(2),
        statement: "Income Statement",
        account_name: "Travel and Entertainment",
        account_type: "Expense",
        account_number: "6700",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: marketingEvents.toFixed(2),
        statement: "Income Statement",
        account_name: "Marketing Events",
        account_type: "Expense",
        account_number: "6757",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: depreciation.toFixed(2),
        statement: "Income Statement",
        account_name: "Depreciation Expense",
        account_type: "Expense",
        account_number: "6800",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: insurance.toFixed(2),
        statement: "Income Statement",
        account_name: "Insurance Expense",
        account_type: "Expense",
        account_number: "6900",
        is_historical: isHistorical,
      },
      // Other Income/Expenses
      {
        links: [],
        balance: (-interestIncome).toFixed(2),
        statement: "Income Statement",
        account_name: "Interest Income",
        account_type: "OthIncome",
        account_number: "7000",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: interestExpense.toFixed(2),
        statement: "Income Statement",
        account_name: "Interest Expense",
        account_type: "OthExpense",
        account_number: "8000",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: taxExpense.toFixed(2),
        statement: "Income Statement",
        account_name: "Income Tax Expense",
        account_type: "OthExpense",
        account_number: "9000",
        is_historical: isHistorical,
      },

      // BALANCE SHEET
      // Assets
      {
        links: [],
        balance: checking.toFixed(2),
        statement: "Balance Sheet",
        account_name: "Checking - Main Operating",
        account_type: "Bank",
        account_number: "1010",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: checkingSub2.toFixed(2),
        statement: "Balance Sheet",
        account_name: "Checking - Sub 2",
        account_type: "Bank",
        account_number: "1011",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: savings.toFixed(2),
        statement: "Balance Sheet",
        account_name: "Savings Account",
        account_type: "Bank",
        account_number: "1020",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: accountsReceivable.toFixed(2),
        statement: "Balance Sheet",
        account_name: "Accounts Receivable",
        account_type: "AcctRec",
        account_number: "1100",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: otherReceivables.toFixed(2),
        statement: "Balance Sheet",
        account_name: "Other Receivables",
        account_type: "AcctRec",
        account_number: "1130",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: inventory.toFixed(2),
        statement: "Balance Sheet",
        account_name: "Inventory",
        account_type: "Inventory",
        account_number: "1200",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: prepaidExpenses.toFixed(2),
        statement: "Balance Sheet",
        account_name: "Prepaid Expenses",
        account_type: "OthCurrAsset",
        account_number: "1250",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: fixedAssets.toFixed(2),
        statement: "Balance Sheet",
        account_name: "Property, Plant & Equipment",
        account_type: "FixedAsset",
        account_number: "1500",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: accumulatedDepreciation.toFixed(2),
        statement: "Balance Sheet",
        account_name: "Accumulated Depreciation",
        account_type: "FixedAsset",
        account_number: "1540",
        is_historical: isHistorical,
      },
      // Liabilities
      {
        links: [],
        balance: (-accountsPayable).toFixed(2),
        statement: "Balance Sheet",
        account_name: "Accounts Payable",
        account_type: "AcctPay",
        account_number: "2000",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: (-accruedExpenses).toFixed(2),
        statement: "Balance Sheet",
        account_name: "Accrued Expenses",
        account_type: "OthCurrLiab",
        account_number: "2210",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: (-accruedPayroll).toFixed(2),
        statement: "Balance Sheet",
        account_name: "Accrued Payroll",
        account_type: "OthCurrLiab",
        account_number: "2220",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: (-deferredRevenue).toFixed(2),
        statement: "Balance Sheet",
        account_name: "Deferred Revenue",
        account_type: "DeferRevenue",
        account_number: "2400",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: (-longTermDebt).toFixed(2),
        statement: "Balance Sheet",
        account_name: "Long-term Debt",
        account_type: "LongTermLiab",
        account_number: "2500",
        is_historical: isHistorical,
      },
      // Equity
      {
        links: [],
        balance: (-1000000).toFixed(2),
        statement: "Balance Sheet",
        account_name: "Common Stock",
        account_type: "Equity",
        account_number: "3000",
        is_historical: isHistorical,
      },
      {
        links: [],
        balance: (-retainedEarnings).toFixed(2),
        statement: "Balance Sheet",
        account_name: "Retained Earnings",
        account_type: "Equity",
        account_number: "3100",
        is_historical: isHistorical,
      },
    ];
  }

  return financialData;
};

export const getDemoFinancialData = (
  userId: string = "demo"
): DemoFinancialData => {
  const currentDate = new Date();
  const dynamicData = generateDynamicFinancialData();
  const monthKeys = Object.keys(dynamicData).sort();
  const startKey = monthKeys[0];
  const endKey = monthKeys[monthKeys.length - 1];

  return {
    id: "demo-instance",
    user_id: userId,
    company_name: "Demo View",
    date_range: `${startKey.replace("-", " ")} - ${endKey.replace("-", " ")}`,
    start_date: startKey,
    end_date: endKey,
    last_updated: `Just now (${currentDate.toLocaleDateString()})`,
    financial_data: dynamicData,
    accounts: [],
  };
};
