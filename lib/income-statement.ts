// Classification rules with normal balance for sign inference
const classificationRules = [
  { name: 'Income', abbreviation: 'INC', netSuiteType: 'Income', isDefault: true, normalBalance: 'Credit' },
  { name: 'Cost of Goods Sold', abbreviation: 'COGS', netSuiteType: 'COGS', isDefault: true, normalBalance: 'Debit' },
  { name: 'COGS Depreciation', abbreviation: 'CDEP', netSuiteType: 'Cost of Goods Sold', isDefault: false, normalBalance: 'Debit' },
  { name: 'Operating Expenses', abbreviation: 'OPEX', netSuiteType: 'Expense', isDefault: true, normalBalance: 'Debit' },
  { name: 'General Depreciation', abbreviation: 'EDEP', netSuiteType: 'Expense', isDefault: false, normalBalance: 'Debit' },
  { name: 'Amortisation', abbreviation: 'AMT', netSuiteType: 'Expense', isDefault: false, normalBalance: 'Debit' },
  { name: 'Interest Income', abbreviation: 'IINC', netSuiteType: 'Other Income', isDefault: false, normalBalance: 'Credit' },
  { name: 'Other Income', abbreviation: 'OINC', netSuiteType: 'Other Income', isDefault: true, normalBalance: 'Credit' },
  { name: 'Interest Expenses', abbreviation: 'IEXP', netSuiteType: 'Other Expense', isDefault: false, normalBalance: 'Debit' },
  { name: 'Other Expenses', abbreviation: 'OEXP', netSuiteType: 'Other Expense', isDefault: true, normalBalance: 'Debit' },
  { name: 'Tax Expenses', abbreviation: 'TEXP', netSuiteType: 'Other Expense', isDefault: false, normalBalance: 'Debit' },
];

export function calculateIncomeStatement(items: any[]) {
  if (!items || items.length === 0) {
    return {
      error: "No financial data provided for income statement calculation."
    };
  }
  
  const enriched = items
    .filter(i => i.statement === 'Income Statement')
    .map(i => {
      const ruleCandidates = classificationRules.filter(r => r.netSuiteType === i.account_type);
      let rule = ruleCandidates.find(r => !r.isDefault && i.account_name.toLowerCase().includes(r.name.toLowerCase()));
      if (!rule) rule = ruleCandidates.find(r => r.isDefault);
      if (!rule) return null;

      const raw = parseFloat(i.balance) || 0;
      const value = rule.normalBalance === 'Credit' ? -raw : raw;
      
      return { 
        ...i, 
        classCode: rule.abbreviation, 
        signedValue: value,
      };
    })
    .filter(Boolean) as Array<any>;

  const sum = (codes: string[]) =>
    enriched.filter(i => codes.includes(i.classCode)).reduce((acc, i) => acc + i.signedValue, 0);

  const sectionMap: Record<string, string[]> = {
    REVENUE: ['INC'],
    COGS: ['COGS', 'CDEP'],
    OPEX: ['OPEX', 'EDEP', 'AMT'],
    OTHER_INCOME: ['IINC', 'OINC'],
    OTHER_EXPENSES: ['IEXP', 'OEXP'],
    TAX: ['TEXP'],
  };

  const revenueTotal    = sum(sectionMap.REVENUE);
  const cogsTotal       = sum(sectionMap.COGS);
  const grossProfit     = revenueTotal - cogsTotal;
  const opexTotal       = sum(sectionMap.OPEX);
  const operatingIncome = grossProfit - opexTotal;
  const otherIncomeTotal     = sum(sectionMap.OTHER_INCOME);
  const otherExpensesTotal   = sum(sectionMap.OTHER_EXPENSES);
  const incomeBeforeTax      = operatingIncome + otherIncomeTotal - otherExpensesTotal;
  const taxTotal         = sum(sectionMap.TAX);
  const netIncome        = incomeBeforeTax - taxTotal;

  return {
    revenueTotal,
    cogsTotal,
    grossProfit,
    opexTotal,
    operatingIncome,
    otherIncomeTotal,
    otherExpensesTotal,
    incomeBeforeTax,
    taxTotal,
    netIncome,
  };
} 