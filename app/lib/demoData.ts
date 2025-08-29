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

export const getDemoFinancialData = (userId: string = "demo"): DemoFinancialData => {
  return {
    id: "demo-instance",
    user_id: userId,
    company_name: "Demo View",
    date_range: "May 2024 - May 2024",
    start_date: "may-2024",
    end_date: "may-2024",
    last_updated: "Just now (1st August 2025 6:22pm)",
    financial_data: {
      "may-2024": [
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
        },
        {
          "links": [],
          "balance": "0",
          "statement": "Balance Sheet",
          "account_name": "Accounts Payable - Trade",
          "account_type": "AcctPay",
          "account_number": "2010"
        },
        {
          "links": [],
          "balance": "0",
          "statement": "Balance Sheet",
          "account_name": "Inventory Received Not Billed",
          "account_type": "OthCurrLiab",
          "account_number": "2220"
        },
        {
          "links": [],
          "balance": "1940073.2604",
          "statement": "Balance Sheet",
          "account_name": "Checking UK",
          "account_type": "Bank",
          "account_number": "1018"
        },
        {
          "links": [],
          "balance": "-4560709.6281",
          "statement": "Balance Sheet",
          "account_name": "Capital Stock",
          "account_type": "Equity",
          "account_number": "3510"
        },
        {
          "links": [],
          "balance": "1712313.93485",
          "statement": "Balance Sheet",
          "account_name": "Inventory in Stock",
          "account_type": "OthCurrAsset",
          "account_number": "1210"
        },
        {
          "links": [],
          "balance": "279354.52",
          "statement": "Balance Sheet",
          "account_name": "Checking - Sub 1",
          "account_type": "Bank",
          "account_number": "1010"
        },
        {
          "links": [],
          "balance": "3306.18045",
          "statement": "Income Statement",
          "account_name": "Marketing Events",
          "account_type": "Expense",
          "account_number": "6757"
        },
        {
          "links": [],
          "balance": "1220.9368",
          "statement": "Income Statement",
          "account_name": "Dues & Subscriptions",
          "account_number": "6320"
        },
        {
          "links": [],
          "balance": "1328.371",
          "statement": "Income Statement",
          "account_name": "Gas",
          "account_type": "Expense",
          "account_number": "6616"
        },
        {
          "links": [],
          "balance": "2169.6984",
          "statement": "Income Statement",
          "account_name": "Social Media Marketing",
          "account_type": "Expense",
          "account_number": "6760"
        },
        {
          "links": [],
          "balance": "5853.71955",
          "statement": "Income Statement",
          "account_name": "Airfare",
          "account_type": "Expense",
          "account_number": "6430"
        },
        {
          "links": [],
          "balance": "3719.48245",
          "statement": "Income Statement",
          "account_name": "Digital Advertising",
          "account_type": "Expense",
          "account_number": "6751"
        },
        {
          "links": [],
          "balance": "1963.0524",
          "statement": "Income Statement",
          "account_name": "Design",
          "account_type": "Expense",
          "account_number": "6752"
        },
        {
          "links": [],
          "balance": "3287.74505",
          "statement": "Income Statement",
          "account_name": "Building Maintenance",
          "account_type": "Expense",
          "account_number": "6611"
        },
        {
          "links": [],
          "balance": "2424.2939",
          "statement": "Income Statement",
          "account_name": "Equipment Rental",
          "account_type": "Expense",
          "account_number": "6620"
        },
        {
          "links": [],
          "balance": "4649.34215",
          "statement": "Income Statement",
          "account_name": "Internet",
          "account_type": "Expense",
          "account_number": "6672"
        },
        {
          "links": [],
          "balance": "295.1883",
          "statement": "Income Statement",
          "account_name": "Travel - Other",
          "account_type": "Expense",
          "account_number": "6465"
        },
        {
          "links": [],
          "balance": "2213.96955",
          "statement": "Income Statement",
          "account_name": "Workers Compensation",
          "account_number": "6312"
        },
        {
          "links": [],
          "balance": "6199.1162",
          "statement": "Income Statement",
          "account_name": "Online Fees",
          "account_type": "Expense",
          "account_number": "6674"
        },
        {
          "links": [],
          "balance": "-1175483.57545",
          "statement": "Income Statement",
          "account_name": "Revenue - Services",
          "account_type": "Income",
          "account_number": "4210"
        },
        {
          "links": [],
          "balance": "7306.08415",
          "statement": "Income Statement",
          "account_name": "Professional Fees",
          "account_type": "Expense",
          "account_number": "6470"
        },
        {
          "links": [],
          "balance": "4723.1174",
          "statement": "Income Statement",
          "account_name": "Train - Subway",
          "account_type": "Expense",
          "account_number": "6455"
        },
        {
          "links": [],
          "balance": "7756.25695",
          "statement": "Income Statement",
          "account_name": "Liability",
          "account_type": "Expense",
          "account_number": "6311"
        },
        {
          "links": [],
          "balance": "3689.9347",
          "statement": "Income Statement",
          "account_name": "Disability",
          "account_type": "Expense",
          "account_number": "6313"
        },
        {
          "links": [],
          "balance": "3247.15225",
          "statement": "Income Statement",
          "account_name": "Parking & Tolls",
          "account_type": "Expense",
          "account_number": "6450"
        },
        {
          "links": [],
          "balance": "38721.82695",
          "statement": "Income Statement",
          "account_name": "Commission Expense",
          "account_type": "Expense",
          "account_number": "6070"
        }
      ]
    },
    accounts: []
  }
} 