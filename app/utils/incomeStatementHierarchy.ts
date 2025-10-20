import { formatCurrency } from "@/lib/utils";

export interface HierarchyNode {
  id: string;
  label: string;
  accountNumber?: string;
  accountType?: string;
  amount: number;
  formattedAmount: string;
  level: number;
  section?: string;
  isSubheader?: boolean;
  isTotal?: boolean;
  isNetTotal?: boolean;
  parentId?: string;
  children?: HierarchyNode[];
  accountId?: string;
  parent_account?: string;
}

export interface Account {
  id: string;
  accountsearchdisplaynamecopy: string;
  acctnumber: string;
  accttype: string;
  parent?: string;
  parent_account?: string;
}

// Classification rules with normal balance for sign inference
const classificationRules = [
  {
    name: "Income",
    abbreviation: "INC",
    netSuiteType: "Income",
    isDefault: true,
    normalBalance: "Credit",
  },
  {
    name: "Cost of Goods Sold",
    abbreviation: "COGS",
    netSuiteType: "COGS",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "COGS Depreciation",
    abbreviation: "CDEP",
    netSuiteType: "Cost of Goods Sold",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Operating Expenses",
    abbreviation: "OPEX",
    netSuiteType: "Expense",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "General Depreciation",
    abbreviation: "EDEP",
    netSuiteType: "Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Amortisation",
    abbreviation: "AMT",
    netSuiteType: "Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Interest Income",
    abbreviation: "IINC",
    netSuiteType: "Other Income",
    isDefault: false,
    normalBalance: "Credit",
  },
  {
    name: "Other Income",
    abbreviation: "OINC",
    netSuiteType: "Other Income",
    isDefault: true,
    normalBalance: "Credit",
  },
  {
    name: "Interest Expenses",
    abbreviation: "IEXP",
    netSuiteType: "Other Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
  {
    name: "Other Expenses",
    abbreviation: "OEXP",
    netSuiteType: "Other Expense",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "Tax Expenses",
    abbreviation: "TEXP",
    netSuiteType: "Other Expense",
    isDefault: false,
    normalBalance: "Debit",
  },
];

// Helper function to format account label with number
export function formatAccountLabel(
  accountName: string,
  accountId: string,
  accountsData: Account[]
): string {
  const account = accountsData.find((a) => a.id === accountId);
  const number = account?.acctnumber;
  return number ? `${number} - ${accountName}` : accountName;
}

// Helper function to get indentation class based on level
export function getIndentationClass(level: number): string {
  const indentMap = {
    0: "pl-0",
    1: "pl-4",
    2: "pl-8",
    3: "pl-12",
    4: "pl-16",
    5: "pl-20",
    6: "pl-24",
  };
  return indentMap[level as keyof typeof indentMap] || "pl-28";
}

// Build account hierarchy recursively
export function buildAccountHierarchy(
  items: any[],
  accountsData: Account[],
  parentId: string | null = null,
  level: number = 0
): HierarchyNode[] {
  // Create lookup maps for accounts
  const accountsById: Record<string, Account> = {};
  const accountsByParent: Record<string, Account[]> = {};

  accountsData.forEach((account) => {
    accountsById[account.id] = account;
    const parent = account.parent || "root";
    if (!accountsByParent[parent]) {
      accountsByParent[parent] = [];
    }
    accountsByParent[parent].push(account);
  });

  // Get accounts for this level
  const accountsAtLevel = parentId
    ? accountsByParent[parentId] || []
    : accountsByParent["root"] || [];

  const nodes: HierarchyNode[] = [];

  // Process each account at this level
  accountsAtLevel.forEach((account) => {
    // Find financial data items for this account
    const accountItems = items.filter(
      (item) =>
        item.account_id === account.id ||
        item.account_name === account.accountsearchdisplaynamecopy
    );

    if (accountItems.length === 0) return;

    // Calculate total amount for this account
    let totalAmount = 0;
    accountItems.forEach((item) => {
      const ruleCandidates = classificationRules.filter(
        (r) => r.netSuiteType === item.account_type
      );
      let rule = ruleCandidates.find(
        (r) =>
          !r.isDefault &&
          item.account_name.toLowerCase().includes(r.name.toLowerCase())
      );
      if (!rule) rule = ruleCandidates.find((r) => r.isDefault);
      if (!rule) return;

      const raw = parseFloat(item.balance || item.amount) || 0;
      const value = rule.normalBalance === "Credit" ? -raw : raw;
      totalAmount += value;
    });

    // Create node for this account
    const node: HierarchyNode = {
      id: `account-${account.id}`,
      label: formatAccountLabel(
        account.accountsearchdisplaynamecopy,
        account.id,
        accountsData
      ),
      accountNumber: account.acctnumber,
      accountType: account.accttype,
      amount: totalAmount,
      formattedAmount: formatCurrency(totalAmount, "USD"),
      level: level,
      parentId: parentId || undefined,
      accountId: account.id,
      parent_account: account.parent_account,
    };

    // Recursively build children
    const children = buildAccountHierarchy(
      items,
      accountsData,
      account.id,
      level + 1
    );
    if (children.length > 0) {
      node.children = children;

      // Add intermediate total for this parent
      const childrenTotal = children.reduce(
        (sum, child) => sum + child.amount,
        0
      );
      const totalNode: HierarchyNode = {
        id: `total-${account.id}`,
        label: `Total - ${account.accountsearchdisplaynamecopy}`,
        amount: childrenTotal,
        formattedAmount: formatCurrency(childrenTotal, "USD"),
        level: level + 1,
        section: `account-${account.id}`,
        isTotal: true,
        parentId: account.id,
      };
      children.push(totalNode);
    }

    nodes.push(node);
  });

  return nodes;
}

// Build categorized income statement with NetSuite structure
export function buildNetSuiteIncomeStatement(
  items: any[],
  accountsData: Account[]
): HierarchyNode[] {
  console.log("🔧 buildNetSuiteIncomeStatement called with:", {
    itemsCount: items?.length || 0,
    accountsCount: accountsData?.length || 0,
    items: items?.slice(0, 3), // First 3 items for debugging
    accounts: accountsData?.slice(0, 3), // First 3 accounts for debugging
  });

  if (!items || !Array.isArray(items) || items.length === 0) {
    console.log("❌ No items provided to buildNetSuiteIncomeStatement");
    return [];
  }

  // Filter income statement items
  const incomeStatementItems = items.filter(
    (i) => i.statement === "Income Statement" || i.statement === "income"
  );

  console.log("📊 Filtered income statement items:", {
    totalItems: items.length,
    incomeStatementItems: incomeStatementItems.length,
    sampleItems: incomeStatementItems.slice(0, 3),
  });

  // Classify and compute signed values
  const enriched = incomeStatementItems
    .map((i) => {
      const accountType = i.account_type || i.type || "";
      const accountName = i.account_name || i.account || "";

      const ruleCandidates = classificationRules.filter(
        (r) => r.netSuiteType === accountType
      );
      let rule = ruleCandidates.find(
        (r) =>
          !r.isDefault &&
          accountName.toLowerCase().includes(r.name.toLowerCase())
      );
      if (!rule) rule = ruleCandidates.find((r) => r.isDefault);
      if (!rule) return null;

      const raw = parseFloat(i.balance || i.amount) || 0;
      const value = rule.normalBalance === "Credit" ? -raw : raw;

      return {
        ...i,
        classCode: rule.abbreviation,
        signedValue: value,
        accountId: i.account_id || i.id,
      };
    })
    .filter(Boolean) as Array<any>;

  // Section codes
  const sectionMap: Record<string, string[]> = {
    INCOME: ["INC"],
    COST_OF_SALES: ["COGS", "CDEP"],
    EXPENSE: ["OPEX", "EDEP", "AMT", "IEXP", "OEXP", "TEXP"],
  };

  const sum = (codes: string[]) =>
    enriched
      .filter((i) => codes.includes(i.classCode))
      .reduce((acc, i) => acc + i.signedValue, 0);

  const incomeTotal = sum(sectionMap.INCOME);
  const costOfSalesTotal = sum(sectionMap.COST_OF_SALES);
  const expenseTotal = sum(sectionMap.EXPENSE);
  const grossProfit = incomeTotal - costOfSalesTotal;
  const netOrdinaryIncome = grossProfit - expenseTotal;

  const rows: HierarchyNode[] = [];

  console.log("🏗️ Building NetSuite structure with totals:", {
    incomeTotal,
    costOfSalesTotal,
    expenseTotal,
    grossProfit,
    netOrdinaryIncome,
  });

  // Add "Ordinary Income/Expense" top-level section
  rows.push({
    id: "ordinary-income-expense",
    label: "Ordinary Income/Expense",
    amount: 0,
    formattedAmount: "",
    level: 0,
    isSubheader: true,
    section: "ordinary-income-expense",
  });

  // Add Income section
  rows.push({
    id: "income",
    label: "Income",
    amount: incomeTotal,
    formattedAmount: formatCurrency(incomeTotal, "USD"),
    level: 1,
    isSubheader: true,
    section: "income",
  });

  // Add income accounts hierarchy
  const incomeAccounts = buildAccountHierarchy(
    enriched.filter((i) => i.classCode === "INC"),
    accountsData,
    null,
    2
  );
  rows.push(...incomeAccounts);

  // Add Income total
  rows.push({
    id: "total-income",
    label: "Total - Income",
    amount: incomeTotal,
    formattedAmount: formatCurrency(incomeTotal, "USD"),
    level: 1,
    isTotal: true,
    section: "income",
  });

  // Add Cost Of Sales section
  rows.push({
    id: "cost-of-sales",
    label: "Cost Of Sales",
    amount: costOfSalesTotal,
    formattedAmount: formatCurrency(costOfSalesTotal, "USD"),
    level: 1,
    isSubheader: true,
    section: "cost-of-sales",
  });

  // Add cost of sales accounts hierarchy
  const costOfSalesAccounts = buildAccountHierarchy(
    enriched.filter((i) => ["COGS", "CDEP"].includes(i.classCode)),
    accountsData,
    null,
    2
  );
  rows.push(...costOfSalesAccounts);

  // Add Cost Of Sales total
  rows.push({
    id: "total-cost-of-sales",
    label: "Total - Cost Of Sales",
    amount: costOfSalesTotal,
    formattedAmount: formatCurrency(costOfSalesTotal, "USD"),
    level: 1,
    isTotal: true,
    section: "cost-of-sales",
  });

  // Add Gross Profit
  rows.push({
    id: "gross-profit",
    label: "Gross Profit",
    amount: grossProfit,
    formattedAmount: formatCurrency(grossProfit, "USD"),
    level: 0,
    isTotal: true,
  });

  // Add Expense section
  rows.push({
    id: "expense",
    label: "Expense",
    amount: expenseTotal,
    formattedAmount: formatCurrency(expenseTotal, "USD"),
    level: 1,
    isSubheader: true,
    section: "expense",
  });

  // Add expense accounts hierarchy
  const expenseAccounts = buildAccountHierarchy(
    enriched.filter((i) =>
      ["OPEX", "EDEP", "AMT", "IEXP", "OEXP", "TEXP"].includes(i.classCode)
    ),
    accountsData,
    null,
    2
  );
  rows.push(...expenseAccounts);

  // Add Expense total
  rows.push({
    id: "total-expense",
    label: "Total - Expense",
    amount: expenseTotal,
    formattedAmount: formatCurrency(expenseTotal, "USD"),
    level: 1,
    isTotal: true,
    section: "expense",
  });

  // Add Net Ordinary Income
  rows.push({
    id: "net-ordinary-income",
    label: "Net Ordinary Income",
    amount: netOrdinaryIncome,
    formattedAmount: formatCurrency(netOrdinaryIncome, "USD"),
    level: 0,
    isNetTotal: true,
  });

  // Add Net Income (same as Net Ordinary Income for now)
  rows.push({
    id: "net-income",
    label: "Net Income",
    amount: netOrdinaryIncome,
    formattedAmount: formatCurrency(netOrdinaryIncome, "USD"),
    level: 0,
    isNetTotal: true,
  });

  console.log("✅ Final NetSuite structure built:", {
    totalRows: rows.length,
    sampleRows: rows.slice(0, 5).map((r) => ({
      id: r.id,
      label: r.label,
      level: r.level,
      isSubheader: r.isSubheader,
      isTotal: r.isTotal,
    })),
  });

  return rows;
}
