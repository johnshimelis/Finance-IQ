/*
  Utility: buildIncomeStatementRows
  ---------------------------------
  Re-implements the logic that existed inside components/financials-table.tsx (buildCategorizedIncomeStatement)
  but returns numeric amounts instead of formatted currency strings. This allows callers (e.g. the
  Forecast Profit & Loss table) to aggregate amounts across multiple periods without having to parse
  currency text.

  The implementation is mostly a copy of the original logic, with the following changes:
  1. The amount fields are stored as raw numbers (positive for debits, negative for credits).
  2. No formatting helpers are used inside the builder – formatting should be handled by the UI layer.
*/

export interface IncomeStatementRow {
  id: string;
  label: string;
  level: number;
  amount: number;
  section?: string;
  accountType?: string;
  isSubheader?: boolean;
  isTotal?: boolean;
  isNetTotal?: boolean;
}

interface AccountInfo {
  id: string;
  name: string;
  parent: string | null;
  parentName: string;
  accountNumber: string;
  accountType: string;
}

// The same classification rules that live in the original component
const classificationRules = [
  { name: 'Income',              abbreviation: 'INC',  netSuiteType: 'Income',        isDefault: true,  normalBalance: 'Credit' },
  { name: 'Cost of Goods Sold',  abbreviation: 'COGS', netSuiteType: 'COGS',          isDefault: true,  normalBalance: 'Debit'  },
  { name: 'COGS Depreciation',   abbreviation: 'CDEP', netSuiteType: 'Cost of Goods Sold', isDefault: false, normalBalance: 'Debit'  },
  { name: 'Operating Expenses',  abbreviation: 'OPEX', netSuiteType: 'Expense',       isDefault: true,  normalBalance: 'Debit'  },
  { name: 'General Depreciation',abbreviation: 'EDEP', netSuiteType: 'Expense',       isDefault: false, normalBalance: 'Debit'  },
  { name: 'Amortisation',        abbreviation: 'AMT',  netSuiteType: 'Expense',       isDefault: false, normalBalance: 'Debit'  },
  { name: 'Interest Income',     abbreviation: 'IINC', netSuiteType: 'Other Income',  isDefault: false, normalBalance: 'Credit' },
  { name: 'Other Income',        abbreviation: 'OINC', netSuiteType: 'Other Income',  isDefault: true,  normalBalance: 'Credit' },
  { name: 'Interest Expenses',   abbreviation: 'IEXP', netSuiteType: 'Other Expense', isDefault: false, normalBalance: 'Debit'  },
  { name: 'Other Expenses',      abbreviation: 'OEXP', netSuiteType: 'Other Expense', isDefault: true,  normalBalance: 'Debit'  },
  { name: 'Tax Expenses',        abbreviation: 'TEXP', netSuiteType: 'Other Expense', isDefault: false, normalBalance: 'Debit'  },
] as const;

type StatementItem = {
  statement: string;
  account_name: string;
  account_type: string;
  balance: string | number; // could be string coming from backend
  // plus any extra fields we don't care about
  [key: string]: any;
}

// Build rows for ONE period (items come from a single fiscal period)
export function buildIncomeStatementRows(items: StatementItem[], accounts: any[] = []): IncomeStatementRow[] {
  // 1. Build account maps (name → info, id → info)
  const accountParentMap: Record<string, AccountInfo> = {};
  const accountNameMap: Record<string, AccountInfo>  = {};

  accounts.forEach(acc => {
    const info: AccountInfo = {
      id: acc.id,
      name: acc.accountsearchdisplaynamecopy || '',
      parent: acc.parent || null,
      parentName: acc.parent_account || '',
      accountNumber: acc.acctnumber || '',
      accountType: acc.accttype || '',
    };

    if (info.name) accountNameMap[info.name.toLowerCase()] = info;
    if (info.id)   accountParentMap[info.id] = info;
  });

  // 2. Enrich each income-statement item with classCode, signed value, parent info …
  const enriched = items
    .filter(i => i.statement === 'Income Statement')
    .map(i => {
      const ruleCandidates = classificationRules.filter(r => r.netSuiteType === i.account_type);
      let rule = ruleCandidates.find(r => !r.isDefault && i.account_name.toLowerCase().includes(r.name.toLowerCase()));
      if (!rule) rule = ruleCandidates.find(r => r.isDefault);
      if (!rule) return null;

      const raw        = typeof i.balance === 'string' ? parseFloat(i.balance || '0') : (i.balance || 0);
      const signed     = rule.normalBalance === 'Credit' ? -raw : raw;

      // parent lookup by name (exact or partial)
      let parentInfo: AccountInfo | null = null;
      const nameLc = i.account_name.toLowerCase();
      if (accountNameMap[nameLc]) {
        parentInfo = accountNameMap[nameLc];
      } else {
        const candidate = Object.keys(accountNameMap).find(key => nameLc.includes(key) || key.includes(nameLc));
        if (candidate) parentInfo = accountNameMap[candidate];
      }

      return {
        ...i,
        classCode: rule.abbreviation,
        signedValue: signed,
        parentInfo,
      };
    })
    .filter(Boolean) as Array<any>;

  // 3. Group children by parent id
  const groupedByParent: Record<string, any[]> = {};
  enriched.forEach(item => {
    if (item.parentInfo && item.parentInfo.parent) {
      const pid = item.parentInfo.parent;
      if (!groupedByParent[pid]) groupedByParent[pid] = [];
      groupedByParent[pid].push(item);
    }
  });

  // 4. Helper to sum by classification codes
  const sumByCodes = (codes: string[]) =>
    enriched.filter(i => codes.includes(i.classCode)).reduce((acc, i) => acc + i.signedValue, 0);

  // 5. Section codes map
  const sectionMap: Record<string,string[]> = {
    REVENUE:        ['INC'],
    COGS:           ['COGS','CDEP'],
    OPEX:           ['OPEX','EDEP','AMT'],
    OTHER_INCOME:   ['IINC','OINC'],
    OTHER_EXPENSES: ['IEXP','OEXP'],
    TAX:            ['TEXP'],
  };

  const revenueTotal    = sumByCodes(sectionMap.REVENUE);
  const cogsTotal       = sumByCodes(sectionMap.COGS);
  const grossProfit     = revenueTotal - cogsTotal;
  const opexTotal       = sumByCodes(sectionMap.OPEX);
  const operatingIncome = grossProfit - opexTotal;
  const otherIncomeTotal   = sumByCodes(sectionMap.OTHER_INCOME);
  const otherExpensesTotal = sumByCodes(sectionMap.OTHER_EXPENSES);
  const incomeBeforeTax    = operatingIncome + otherIncomeTotal - otherExpensesTotal;
  const taxTotal        = sumByCodes(sectionMap.TAX);
  const netIncome       = incomeBeforeTax - taxTotal;

  const rows: IncomeStatementRow[] = [];

  const addSection = (title: string, codes: string[], total: number) => {
    // Section header (level 0)
    rows.push({
      id: title,
      label: title.replace(/_/g,' '),
      level: 0,
      amount: total,
      section: title,
      isSubheader: true,
    });

    // Calculate parent totals and orphan items first
    const itemsForCodes = enriched.filter(i => codes.includes(i.classCode));

    const parentTotals: Record<string, number> = {};
    const itemsWithoutParent: any[] = [];

    itemsForCodes.forEach(it => {
      if (it.parentInfo && it.parentInfo.parent) {
        const pid = it.parentInfo.parent;
        parentTotals[pid] = (parentTotals[pid] || 0) + it.signedValue;
      } else {
        itemsWithoutParent.push(it);
      }
    });

    // Parent rows (level 1)
    Object.entries(parentTotals).forEach(([pid, totalVal], idx) => {
      const parentAcc = accountParentMap[pid];
      const parentSectionId = `${title}-parent-${pid}`;

      rows.push({
        id: `${title}-parent-${idx}`,
        label: parentAcc?.name || `Account Group ${idx+1}`,
        level: 1,
        amount: totalVal,
        section: parentSectionId,
        accountType: parentAcc?.accountType || '',
        isSubheader: true,
      });

      (groupedByParent[pid] || []).filter(i=>codes.includes(i.classCode)).forEach((child, cidx) => {
        rows.push({
          id: `${title}-parent-${pid}-child-${cidx}`,
          label: child.account_name,
          level: 2,
          amount: child.signedValue,
          section: parentSectionId,
          accountType: child.account_type,
        });
      });

      // Parent total row
      rows.push({
        id: `${title}-parent-${pid}-total`,
        label: `TOTAL ${parentAcc?.name || `Account Group ${idx+1}`}`,
        level: 2,
        amount: totalVal,
        section: parentSectionId,
        isTotal: true,
      });
    });

    // Orphans (level 1)
    itemsWithoutParent.forEach((it, idx) => {
      rows.push({
        id: `${title}-noparent-${idx}`,
        label: it.account_name,
        level: 1,
        amount: it.signedValue,
        section: title,
        accountType: it.account_type,
      });
    });

    // Section total row
    rows.push({
      id: `${title}-total`,
      label: `TOTAL ${title.replace(/_/g,' ')}`,
      level: 1,
      amount: total,
      section: title,
      isTotal: true,
    });
  };

  // Build all sections in the canonical order
  addSection('REVENUE',        sectionMap.REVENUE,        revenueTotal);
  addSection('COGS',           sectionMap.COGS,           cogsTotal);
  rows.push({ id:'gross-profit', label:'GROSS PROFIT', level:0, amount:grossProfit, isTotal:true });
  addSection('OPEX',           sectionMap.OPEX,           opexTotal);
  rows.push({ id:'operating-income', label:'OPERATING INCOME', level:0, amount:operatingIncome, isTotal:true });
  addSection('OTHER_INCOME',   sectionMap.OTHER_INCOME,   otherIncomeTotal);
  addSection('OTHER_EXPENSES', sectionMap.OTHER_EXPENSES, otherExpensesTotal);
  rows.push({ id:'income-before-tax', label:'INCOME BEFORE TAX', level:0, amount:incomeBeforeTax, isTotal:true });
  addSection('TAX',            sectionMap.TAX,            taxTotal);
  rows.push({ id:'net-income',        label:'NET INCOME',        level:0, amount:netIncome,      isNetTotal:true });

  return rows;
} 