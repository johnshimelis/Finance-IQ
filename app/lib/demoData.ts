export interface DemoFinancialData {
  id: string
  user_id: string
  company_name: string
  date_range: string
  start_date: string
  end_date: string
  last_updated: string
  financial_data: Record<string, any[]>
  accounts: any[]
}

const generateDynamicFinancialData = () => {
  const currentDate = new Date();
  const monthNames = ['january', 'february', 'march', 'april', 'may', 'june',
                     'july', 'august', 'september', 'october', 'november', 'december'];

  const financialData: Record<string, any[]> = {};

  // Generate last 12 months of data
  for (let i = 11; i >= 0; i--) {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
    const monthName = monthNames[date.getMonth()];
    const year = date.getFullYear();
    const key = `${monthName}-${year}`;

    // Generate realistic financial data for each month
    const baseRevenue = 800000 + (i * 15000) + (Math.random() * 50000);
    const baseCOGS = baseRevenue * (0.15 + Math.random() * 0.05);
    const baseExpenses = baseRevenue * (0.12 + Math.random() * 0.03);

    financialData[key] = [
      {
        "links": [],
        "balance": (-baseRevenue).toString(),
        "statement": "Income Statement",
        "account_name": "Revenue - Services",
        "account_type": "Income",
        "account_number": "4210"
      },
      {
        "links": [],
        "balance": baseCOGS.toString(),
        "statement": "Income Statement",
        "account_name": "Cost of Goods Sold",
        "account_type": "COGS",
        "account_number": "5000"
      },
      {
        "links": [],
        "balance": baseExpenses.toString(),
        "statement": "Income Statement",
        "account_name": "Operating Expenses",
        "account_type": "Expense",
        "account_number": "6000"
      },
      {
        "links": [],
        "balance": "778081.59",
        "statement": "Balance Sheet",
        "account_name": "Checking - Sub 2",
        "account_type": "Bank",
        "account_number": "1011"
      },
      {
        "links": [],
        "balance": "-1322309.32425",
        "statement": "Balance Sheet",
        "account_name": "Accrued Expenses",
        "account_type": "OthCurrLiab",
        "account_number": "2210"
      },
      {
        "links": [],
        "balance": "1708466.1697",
        "statement": "Balance Sheet",
        "account_name": "Other Receivables",
        "account_type": "AcctRec",
        "account_number": "1130"
      }
    ];
  }

  return financialData;
};

export const getDemoFinancialData = (userId: string = "demo"): DemoFinancialData => {
  const currentDate = new Date();
  const dynamicData = generateDynamicFinancialData();
  const monthKeys = Object.keys(dynamicData).sort();
  const startKey = monthKeys[0];
  const endKey = monthKeys[monthKeys.length - 1];

  return {
    id: "demo-instance",
    user_id: userId,
    company_name: "Demo View",
    date_range: `${startKey.replace('-', ' ')} - ${endKey.replace('-', ' ')}`,
    start_date: startKey,
    end_date: endKey,
    last_updated: `Just now (${currentDate.toLocaleDateString()})`,
    financial_data: dynamicData,
    accounts: []
  }
}