interface IncomeEntry {
  balance: string;
  date: string;
  account_type: string;
  abbr?: string;
  statement?: string;
  [key: string]: any;
}


export const calculateTotalIncomeBalance = (entries: IncomeEntry[]): number => {
  // Filter for entries with account_type containing "Income"
  const incomeEntries = entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('income')
  );

  // Calculate sum of all balance values - preserve signs
  const totalBalance = incomeEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export const getAllIncomeEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('income')
  );
};

export const getCOGSEntries = (entries: IncomeEntry[]): IncomeEntry[] => {


  const cogsEntries = entries.filter(entry =>
    (entry.account_type?.toLowerCase?.().includes('cogs') ||
    entry.account_type?.toLowerCase?.().includes('cost of goods sold')) &&
    (
      entry.statement?.toLowerCase() === 'income statement' || // Include from Income Statement
      entry.statement === undefined || // For backward compatibility
      (entry.statement && entry.statement.toLowerCase() !== 'balance sheet') // Exclude from Balance Sheet
    )
  );


  return cogsEntries;
};

export const calculateTotalCOGSBalance = (entries: IncomeEntry[]): number => {

  const cogsEntries = getCOGSEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = cogsEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);


  return totalBalance;
};

export const getExpenseEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('expense')
  );
};

export const calculateTotalExpenseBalance = (entries: IncomeEntry[]): number => {
  const expenseEntries = getExpenseEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = expenseEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export const getAccountsReceivableEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('acctrec') ||
    entry.account_type?.toLowerCase?.().includes('accounts receivable')
  );
};

export const calculateTotalAccountsReceivableBalance = (entries: IncomeEntry[]): number => {
  const arEntries = getAccountsReceivableEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = arEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface AccountsReceivableChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateAccountsReceivableChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): AccountsReceivableChange => {
  // Calculate AR totals for both months
  const previousMonthTotal = calculateTotalAccountsReceivableBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalAccountsReceivableBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in AR (positive difference) is a cash outflow (negative)
  // A decrease in AR (negative difference) is a cash inflow (positive)
  const adjustedValue = -difference;
  const type = adjustedValue >= 0 ? 'positive' : 'negative';
  const icon = adjustedValue >= 0 ? 'positive' : 'negative';



  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

export interface OtherCurrentAssetChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const getOtherCurrentAssetEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('othcurrasset') ||
    entry.account_type?.toLowerCase?.().includes('other current asset')
  );
};

export const calculateTotalOtherCurrentAssetBalance = (entries: IncomeEntry[]): number => {
  const assetEntries = getOtherCurrentAssetEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = assetEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export const calculateOtherCurrentAssetChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): OtherCurrentAssetChange => {
  // Calculate Other Current Asset totals for both months
  const previousMonthTotal = calculateTotalOtherCurrentAssetBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalOtherCurrentAssetBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in other current assets (positive difference) is a cash outflow (negative)
  // A decrease in other current assets (negative difference) is a cash inflow (positive)
  const adjustedValue = -difference;
  const type = adjustedValue >= 0 ? 'positive' : 'negative';
  const icon = adjustedValue >= 0 ? 'positive' : 'negative';

  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

export interface AccountsPayableChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const getAccountsPayableEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('acctpay') ||
    entry.account_type?.toLowerCase?.().includes('accounts payable')
  );
};

export const calculateTotalAccountsPayableBalance = (entries: IncomeEntry[]): number => {
  const apEntries = getAccountsPayableEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = apEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export const calculateAccountsPayableChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): AccountsPayableChange => {
  // Calculate AP totals for both months
  const previousMonthTotal = calculateTotalAccountsPayableBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalAccountsPayableBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in AP (positive difference) is a cash inflow (positive)
  // A decrease in AP (negative difference) is a cash outflow (negative)
  const type = difference >= 0 ? 'positive' : 'negative';
  const icon = difference >= 0 ? 'positive' : 'negative';

  return {
    value: difference,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

export interface CreditCardChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const getCreditCardEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('credit card') ||
    entry.account_type?.toLowerCase?.().includes('credit')
  );
};

export const calculateTotalCreditCardBalance = (entries: IncomeEntry[]): number => {
  const ccEntries = getCreditCardEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = ccEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export const calculateCreditCardChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): CreditCardChange => {
  const previousMonthTotal = calculateTotalCreditCardBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalCreditCardBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in credit card liabilities (positive difference) is a cash inflow (positive)
  // A decrease in credit card liabilities (negative difference) is a cash outflow (negative)
  const type = difference >= 0 ? 'positive' : 'negative';
  const icon = difference >= 0 ? 'positive' : 'negative';

  return {
    value: difference,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

export interface DeferredRevenueChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const getDeferredRevenueEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('deferred revenue') ||
    entry.account_type?.toLowerCase?.().includes('deferrevenue')
  );
};

export const calculateTotalDeferredRevenueBalance = (entries: IncomeEntry[]): number => {
  const drEntries = getDeferredRevenueEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = drEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export const calculateDeferredRevenueChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): DeferredRevenueChange => {
  const previousMonthTotal = calculateTotalDeferredRevenueBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalDeferredRevenueBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in deferred revenue (positive difference) is a cash inflow (positive)
  // A decrease in deferred revenue (negative difference) is a cash outflow (negative)
  const type = difference >= 0 ? 'positive' : 'negative';
  const icon = difference >= 0 ? 'positive' : 'negative';

  return {
    value: difference,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Tax Liability entries (TL)
export const getTaxLiabilityEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('tax liability') ||
    entry.abbr?.toLowerCase() === 'tl'
  );
};

export const calculateTotalTaxLiabilityBalance = (entries: IncomeEntry[]): number => {
  const tlEntries = getTaxLiabilityEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = tlEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface TaxLiabilityChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateTaxLiabilityChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): TaxLiabilityChange => {
  const previousMonthTotal = calculateTotalTaxLiabilityBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalTaxLiabilityBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in tax liability (positive difference) is a cash inflow (positive)
  // A decrease in tax liability (negative difference) is a cash outflow (negative)
  const type = difference >= 0 ? 'positive' : 'negative';
  const icon = difference >= 0 ? 'positive' : 'negative';

  return {
    value: difference,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

export interface OtherCurrentLiabilitiesChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const getOtherCurrentLiabilitiesEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('othcurrliab') ||
    entry.account_type?.toLowerCase?.().includes('other current liabilities')
  );
};

export const calculateTotalOtherCurrentLiabilitiesBalance = (entries: IncomeEntry[]): number => {

  const liabEntries = getOtherCurrentLiabilitiesEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = liabEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export const calculateOtherCurrentLiabilitiesChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): OtherCurrentLiabilitiesChange => {
  const previousMonthTotal = calculateTotalOtherCurrentLiabilitiesBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalOtherCurrentLiabilitiesBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in other current liabilities (positive difference) is a cash inflow (positive)
  // A decrease in other current liabilities (negative difference) is a cash outflow (negative)
  const type = difference >= 0 ? 'positive' : 'negative';
  const icon = difference >= 0 ? 'positive' : 'negative';

  return {
    value: difference,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Fixed Assets entries (FA)
export const getFixedAssetsEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('fixed assets') ||
    entry.account_type?.toLowerCase?.().includes('non-current assets') ||
    entry.account_type?.toLowerCase?.().includes('noncurrasset') ||
    entry.abbr?.toLowerCase() === 'fa'
  );
};

export const calculateTotalFixedAssetsBalance = (entries: IncomeEntry[]): number => {
  const faEntries = getFixedAssetsEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = faEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface FixedAssetsChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateFixedAssetsChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): FixedAssetsChange => {
  // Calculate Fixed Assets totals for both months
  const previousMonthTotal = calculateTotalFixedAssetsBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalFixedAssetsBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in fixed assets (positive difference) is a cash outflow (negative)
  // A decrease in fixed assets (negative difference) is a cash inflow (positive)
  const adjustedValue = -difference;
  const type = adjustedValue >= 0 ? 'positive' : 'negative';
  const icon = adjustedValue >= 0 ? 'positive' : 'negative';

  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Intangible Assets entries (IA)
export const getIntangibleAssetsEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('intangible assets') ||
    entry.abbr?.toLowerCase() === 'ia'
  );
};

export const calculateTotalIntangibleAssetsBalance = (entries: IncomeEntry[]): number => {
  const iaEntries = getIntangibleAssetsEntries(entries);



  // Calculate sum of all balance values - preserve signs
  const totalBalance = iaEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface IntangibleAssetsChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateIntangibleAssetsChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): IntangibleAssetsChange => {
  // Calculate Intangible Assets totals for both months
  const previousMonthTotal = calculateTotalIntangibleAssetsBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalIntangibleAssetsBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;




  // For cash flow purposes, an increase in intangible assets (positive difference) is a cash outflow (negative)
  // A decrease in intangible assets (negative difference) is a cash inflow (positive)
  const adjustedValue = -difference;
  const type = adjustedValue >= 0 ? 'positive' : 'negative';
  const icon = adjustedValue >= 0 ? 'positive' : 'negative';

  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Included in Other Income entries
export const getOtherIncomeEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('included in other income') ||
    entry.account_type?.toLowerCase?.().includes('other income') ||
    entry.abbr?.toLowerCase() === 'othinc'
  );
};

export const calculateTotalOtherIncomeBalance = (entries: IncomeEntry[]): number => {
  const otherIncomeEntries = getOtherIncomeEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = otherIncomeEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface OtherIncomeChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateOtherIncomeChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): OtherIncomeChange => {
  // Calculate Other Income totals for both months
  const previousMonthTotal = calculateTotalOtherIncomeBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalOtherIncomeBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For other income, use the actual difference (positive or negative)
  const type = difference >= 0 ? 'positive' : 'negative';
  const icon = difference >= 0 ? 'positive' : 'negative';

  return {
    value: difference,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Other Non-Current Assets entries
export const getOtherNonCurrentAssetsEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('other asset') ||
    entry.account_type?.toLowerCase?.().includes('other non-current assets')
  );
};

export const calculateTotalOtherNonCurrentAssetsBalance = (entries: IncomeEntry[]): number => {
  const otherNonCurrentAssetsEntries = getOtherNonCurrentAssetsEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = otherNonCurrentAssetsEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface OtherNonCurrentAssetsChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateOtherNonCurrentAssetsChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): OtherNonCurrentAssetsChange => {
  // Calculate Other Non-Current Assets totals for both months
  const previousMonthTotal = calculateTotalOtherNonCurrentAssetsBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalOtherNonCurrentAssetsBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in other non-current assets (positive difference) is a cash outflow (negative)
  // A decrease in other non-current assets (negative difference) is a cash inflow (positive)
  const adjustedValue = -difference;
  const type = adjustedValue >= 0 ? 'positive' : 'negative';
  const icon = adjustedValue >= 0 ? 'positive' : 'negative';

  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Short Term Debt entries (STD)
export const getShortTermDebtEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('short term debt') ||
    entry.abbr?.toLowerCase() === 'std'
  );
};

export const calculateTotalShortTermDebtBalance = (entries: IncomeEntry[]): number => {
  const stdEntries = getShortTermDebtEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = stdEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface ShortTermDebtChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateShortTermDebtChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): ShortTermDebtChange => {
  // Calculate Short Term Debt totals for both months
  const previousMonthTotal = calculateTotalShortTermDebtBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalShortTermDebtBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in short term debt (positive difference) is a cash inflow (positive)
  // A decrease in short term debt (negative difference) is a cash outflow (negative)
  const type = difference >= 0 ? 'positive' : 'negative';
  const icon = difference >= 0 ? 'positive' : 'negative';

  return {
    value: difference,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Long Term Debt entries (LTD)
export const getLongTermDebtEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('long term debt') ||
    entry.abbr?.toLowerCase() === 'ltd'
  );
};

export const calculateTotalLongTermDebtBalance = (entries: IncomeEntry[]): number => {
  const ltdEntries = getLongTermDebtEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = ltdEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface LongTermDebtChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateLongTermDebtChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): LongTermDebtChange => {
  // Calculate Long Term Debt totals for both months
  const previousMonthTotal = calculateTotalLongTermDebtBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalLongTermDebtBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in long term debt (positive difference) is a cash inflow (positive)
  // A decrease in long term debt (negative difference) is a cash outflow (negative)
  const type = difference >= 0 ? 'positive' : 'negative';
  const icon = difference >= 0 ? 'positive' : 'negative';

  return {
    value: difference,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Dividends entries (DIV)
export const getDividendsEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('dividends') ||
    entry.abbr?.toLowerCase() === 'div'
  );
};

export const calculateTotalDividendsBalance = (entries: IncomeEntry[]): number => {
  const divEntries = getDividendsEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = divEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface DividendsChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateDividendsChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): DividendsChange => {
  // Calculate Dividends totals for both months
  const previousMonthTotal = calculateTotalDividendsBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalDividendsBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in dividends (positive difference) is a cash outflow (negative)
  // A decrease in dividends (negative difference) is a cash inflow (positive)
  const adjustedValue = -difference;
  const type = adjustedValue >= 0 ? 'positive' : 'negative';
  const icon = adjustedValue >= 0 ? 'positive' : 'negative';

  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Unbilled Receivable entries (UBR)
export const getUnbilledReceivableEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('unbilled receivable') ||
    entry.abbr?.toLowerCase() === 'ubr'
  );
};

export const calculateTotalUnbilledReceivableBalance = (entries: IncomeEntry[]): number => {
  const ubrEntries = getUnbilledReceivableEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = ubrEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface UnbilledReceivableChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateUnbilledReceivableChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): UnbilledReceivableChange => {
  // Calculate UBR totals for both months
  const previousMonthTotal = calculateTotalUnbilledReceivableBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalUnbilledReceivableBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in unbilled receivables (positive difference) is a cash outflow (negative)
  // A decrease in unbilled receivables (negative difference) is a cash inflow (positive)
  const adjustedValue = -difference;
  const type = adjustedValue >= 0 ? 'positive' : 'negative';
  const icon = adjustedValue >= 0 ? 'positive' : 'negative';

  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Inventory entries (INV)
export const getInventoryEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('inventory') ||
    entry.abbr?.toLowerCase() === 'inv'
  );
};

export const calculateTotalInventoryBalance = (entries: IncomeEntry[]): number => {
  const invEntries = getInventoryEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = invEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface InventoryChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateInventoryChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): InventoryChange => {
  // Calculate Inventory totals for both months
  const previousMonthTotal = calculateTotalInventoryBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalInventoryBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in inventory (positive difference) is a cash outflow (negative)
  // A decrease in inventory (negative difference) is a cash inflow (positive)
  const adjustedValue = -difference;
  const type = adjustedValue >= 0 ? 'positive' : 'negative';
  const icon = adjustedValue >= 0 ? 'positive' : 'negative';

  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get Work in Progress entries (WIP)
export const getWorkInProgressEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry.account_type?.toLowerCase?.().includes('work in progress') ||
    entry.account_type?.toLowerCase?.().includes('wip') ||
    entry.abbr?.toLowerCase() === 'wip'
  );
};

export const calculateTotalWorkInProgressBalance = (entries: IncomeEntry[]): number => {
  const wipEntries = getWorkInProgressEntries(entries);

  // Calculate sum of all balance values - preserve signs
  const totalBalance = wipEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface WorkInProgressChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateWorkInProgressChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): WorkInProgressChange => {
  // Calculate WIP totals for both months
  const previousMonthTotal = calculateTotalWorkInProgressBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalWorkInProgressBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;

  // For cash flow purposes, an increase in WIP (positive difference) is a cash outflow (negative)
  // A decrease in WIP (negative difference) is a cash inflow (positive)
  const adjustedValue = -difference;
  const type = adjustedValue >= 0 ? 'positive' : 'negative';
  const icon = adjustedValue >= 0 ? 'positive' : 'negative';

  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// New function to get bank account entries
export const getBankAccountEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry =>
    entry?.account_type?.toLowerCase?.().includes('bank')
  );
};

// Calculate total bank account balance
export const calculateTotalBankAccountBalance = (entries: IncomeEntry[]): number => {
  const bankEntries = getBankAccountEntries(entries);

  const totalBalance = bankEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface BankAccountChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateBankAccountChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): BankAccountChange => {
  const previousMonthTotal = calculateTotalBankAccountBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalBankAccountBalance(currentMonthEntries);

  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;
  
  // Determine if the change is positive or negative
  const type = difference >= 0 ? 'positive' : 'negative';
  const icon = difference >= 0 ? 'positive' : 'negative';

  return {
    value: difference,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};

// Get COGS Depreciation entries (CDEP)
export const getCOGSDepreciationEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry => 
    entry.account_type?.toLowerCase?.().includes('cogs depreciation') || 
    entry.abbr?.toLowerCase() === 'cdep'
  );
};

// Calculate total COGS Depreciation balance
export const calculateTotalCOGSDepreciationBalance = (entries: IncomeEntry[]): number => {
  const cdepEntries = getCOGSDepreciationEntries(entries);
  
  const totalBalance = cdepEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

// Get General Depreciation entries (EDEP)
export const getGeneralDepreciationEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry => 
    entry.account_type?.toLowerCase?.().includes('general depreciation') || 
    entry.abbr?.toLowerCase() === 'edep'
  );
};

// Calculate total General Depreciation balance
export const calculateTotalGeneralDepreciationBalance = (entries: IncomeEntry[]): number => {
  const edepEntries = getGeneralDepreciationEntries(entries);
  
  const totalBalance = edepEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;   
  }, 0);

  return totalBalance;
};

// Get Amortization entries (AMT)
export const getAmortizationEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry => 
    entry.account_type?.toLowerCase?.().includes('amortization') || 
    entry.abbr?.toLowerCase() === 'amt'
  );
};

// Calculate total Amortization balance
export const calculateTotalAmortizationBalance = (entries: IncomeEntry[]): number => {
  const amtEntries = getAmortizationEntries(entries);
  
  const totalBalance = amtEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

// Add this function to calculate Net Cash Flow
export function calculateNetCashFlow(currentData: any[], previousPeriodData: any[] = []): number {
  if (!previousPeriodData.length) {
    return 0; // Can't calculate if no previous period data
  }

  // Following the same calculations as in cash-flow.tsx
  
  // Income statement calculations
  const revenue = Math.abs(calculateTotalIncomeBalance(currentData));
  const cogs = calculateTotalCOGSBalance(currentData);
  const grossProfit = revenue - cogs;
  const operatingExpenses = calculateTotalExpenseBalance(currentData);
  const ebit = grossProfit - operatingExpenses;

  // Adjustments
  const cogsDep = calculateTotalCOGSDepreciationBalance(currentData);
  const genDep = calculateTotalGeneralDepreciationBalance(currentData);
  const amort = calculateTotalAmortizationBalance(currentData);

  // Working capital changes
  const ar = calculateAccountsReceivableChange(previousPeriodData, currentData).value;
  const ubr = calculateUnbilledReceivableChange(previousPeriodData, currentData).value;
  const inv = calculateInventoryChange(previousPeriodData, currentData).value;
  const wip = calculateWorkInProgressChange(previousPeriodData, currentData).value;
  const oca = calculateOtherCurrentAssetChange(previousPeriodData, currentData).value;
  const ap = calculateAccountsPayableChange(currentData, previousPeriodData).value;
  const cc = calculateCreditCardChange(currentData, previousPeriodData).value;
  const tl = calculateTaxLiabilityChange(previousPeriodData, currentData).value;
  const dr = calculateDeferredRevenueChange(currentData, previousPeriodData).value;
  const ocl = calculateOtherCurrentLiabilitiesChange(currentData, previousPeriodData).value;

  // Calculate working capital changes total
  const workingCapitalChanges = ar + ubr + inv + wip + oca + ap + cc + tl + dr + ocl;

  // Operating cash flow
  const operatingCashFlow = ebit + cogsDep + genDep + amort + workingCapitalChanges;

  // Investing activities
  const fa = calculateFixedAssetsChange(previousPeriodData, currentData).value;
  const ia = calculateIntangibleAssetsChange(previousPeriodData, currentData).value;
  const proceeds = calculateOtherIncomeChange(previousPeriodData, currentData).value;
  const onca = calculateOtherNonCurrentAssetsChange(previousPeriodData, currentData).value;

  // Free cash flow
  const freeCashFlow = operatingCashFlow + fa + ia + proceeds + onca;

  // Financing activities
  const stdProceeds = calculateShortTermDebtChange(previousPeriodData, currentData).value;
  const ltdProceeds = calculateLongTermDebtChange(previousPeriodData, currentData).value;
  const equity = calculateEquityChange(previousPeriodData, currentData).value;

  // Net cash flow
  const netCashFlow = freeCashFlow + stdProceeds + ltdProceeds + equity;

  return netCashFlow;
}

// Add this function to format cash flow values
export function formatCashFlow(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(value);
}

// Get All Equity entries 
export const getEquityEntries = (entries: IncomeEntry[]): IncomeEntry[] => {
  return entries.filter(entry => 
    entry.account_type?.toLowerCase?.().includes('equity')
  );
};

export const calculateTotalEquityBalance = (entries: IncomeEntry[]): number => {
  const equityEntries = getEquityEntries(entries);
  
  // Calculate sum of all balance values - preserve signs
  const totalBalance = equityEntries.reduce((sum, entry) => {
    const balance = parseFloat(entry.balance);
    return sum + balance;
  }, 0);

  return totalBalance;
};

export interface EquityChange {
  value: number;
  type: 'positive' | 'negative';
  icon: 'positive' | 'negative';
  previousMonthTotal: number;
  currentMonthTotal: number;
  difference: number;
}

export const calculateEquityChange = (
  previousMonthEntries: IncomeEntry[],
  currentMonthEntries: IncomeEntry[]
): EquityChange => {
  // Calculate Equity totals for both months
  const previousMonthTotal = calculateTotalEquityBalance(previousMonthEntries);
  const currentMonthTotal = calculateTotalEquityBalance(currentMonthEntries);
  
  // Calculate the difference
  const difference = currentMonthTotal - previousMonthTotal;
  
  // For cash flow purposes, show equity changes as positive values
  // since equity increases represent cash inflows to the business
  const adjustedValue = Math.abs(difference);
  const type = 'positive';
  const icon = 'positive';

  return {
    value: adjustedValue,
    type,
    icon,
    previousMonthTotal,
    currentMonthTotal,
    difference
  };
};