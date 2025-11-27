// Dependency configuration for forecasting system
export interface DependencyRule {
  sourceAccount: string;
  sourceAccountType: string;
  targetAccounts: Array<{
    accountName: string;
    accountType: string;
    calculationType: 'percentage' | 'fixed' | 'formula' | 'cascade';
    value?: number; // For percentage or fixed calculations
    formula?: string; // For formula-based calculations
    cascadeDirection?: 'forward' | 'backward'; // For cascade calculations
  }>;
  affectsPeriods: 'all_future' | 'specific_periods' | 'next_period_only';
  specificPeriods?: string[]; // Only used if affectsPeriods is 'specific_periods'
}

export interface AccountDependency {
  accountName: string;
  accountType: string;
  dependencies: DependencyRule[];
}

// Predefined dependency rules
export const DEPENDENCY_RULES: AccountDependency[] = [
  // Revenue dependencies
  {
    accountName: 'Revenue',
    accountType: 'Income',
    dependencies: [
      {
        sourceAccount: 'Revenue',
        sourceAccountType: 'Income',
        targetAccounts: [
          {
            accountName: 'Cost of Goods Sold',
            accountType: 'COGS',
            calculationType: 'percentage',
            value: 0.65 // 65% of revenue
          },
          {
            accountName: 'Accounts Receivable',
            accountType: 'Asset',
            calculationType: 'percentage',
            value: 0.15 // 15% of revenue
          },
          {
            accountName: 'Sales Tax Payable',
            accountType: 'Liability',
            calculationType: 'percentage',
            value: 0.08 // 8% of revenue
          }
        ],
        affectsPeriods: 'all_future'
      }
    ]
  },

  // COGS dependencies
  {
    accountName: 'Cost of Goods Sold',
    accountType: 'COGS',
    dependencies: [
      {
        sourceAccount: 'Cost of Goods Sold',
        sourceAccountType: 'COGS',
        targetAccounts: [
          {
            accountName: 'Inventory',
            accountType: 'Asset',
            calculationType: 'percentage',
            value: 0.25 // 25% of COGS
          },
          {
            accountName: 'Accounts Payable',
            accountType: 'Liability',
            calculationType: 'percentage',
            value: 0.12 // 12% of COGS
          }
        ],
        affectsPeriods: 'all_future'
      }
    ]
  },

  // Operating Expenses dependencies
  {
    accountName: 'Operating Expenses',
    accountType: 'Expense',
    dependencies: [
      {
        sourceAccount: 'Operating Expenses',
        sourceAccountType: 'Expense',
        targetAccounts: [
          {
            accountName: 'Accrued Expenses',
            accountType: 'Liability',
            calculationType: 'percentage',
            value: 0.05 // 5% of operating expenses
          }
        ],
        affectsPeriods: 'all_future'
      }
    ]
  },

  // Net Income dependencies (calculated automatically)
  {
    accountName: 'Net Income',
    accountType: 'NI_SUM',
    dependencies: [
      {
        sourceAccount: 'Net Income',
        sourceAccountType: 'NI_SUM',
        targetAccounts: [
          {
            accountName: 'Retained Earnings',
            accountType: 'RE_SUM',
            calculationType: 'cascade',
            cascadeDirection: 'forward'
          },
          {
            accountName: 'Cash',
            accountType: 'Asset',
            calculationType: 'percentage',
            value: 0.1 // 10% of net income goes to cash
          }
        ],
        affectsPeriods: 'all_future'
      }
    ]
  }
];

// Helper function to find dependencies for a specific account
export const findDependenciesForAccount = (
  accountName: string,
  accountType: string
): DependencyRule[] => {
  const accountDependency = DEPENDENCY_RULES.find(
    rule => rule.accountName === accountName && rule.accountType === accountType
  );
  return accountDependency?.dependencies || [];
};

// Helper function to find all accounts that depend on a specific account
export const findDependentAccounts = (
  accountName: string,
  accountType: string
): Array<{ accountName: string; accountType: string; rule: DependencyRule }> => {
  const dependentAccounts: Array<{ accountName: string; accountType: string; rule: DependencyRule }> = [];
  
  DEPENDENCY_RULES.forEach(accountDependency => {
    accountDependency.dependencies.forEach(rule => {
      if (rule.sourceAccount === accountName && rule.sourceAccountType === accountType) {
        rule.targetAccounts.forEach(target => {
          dependentAccounts.push({
            accountName: target.accountName,
            accountType: target.accountType,
            rule
          });
        });
      }
    });
  });
  
  return dependentAccounts;
};

// Helper function to get affected periods
export const getAffectedPeriods = (
  rule: DependencyRule,
  currentPeriod: string,
  allPeriods: string[]
): string[] => {
  switch (rule.affectsPeriods) {
    case 'all_future':
      const currentIndex = allPeriods.indexOf(currentPeriod);
      return allPeriods.slice(currentIndex + 1);
    case 'specific_periods':
      return rule.specificPeriods || [];
    case 'next_period_only':
      const currentIdx = allPeriods.indexOf(currentPeriod);
      return currentIdx < allPeriods.length - 1 ? [allPeriods[currentIdx + 1]] : [];
    default:
      return [];
  }
}; 
