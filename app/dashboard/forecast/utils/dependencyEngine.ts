import { 
  DependencyRule, 
  findDependenciesForAccount, 
  findDependentAccounts, 
  getAffectedPeriods 
} from './dependencyConfig';

export interface ForecastEntry {
  accountName: string;
  accountType: string;
  category: string;
  historical: Record<string, number>;
  forecasted: Record<string, number>;
  forecastMethod: 'manual' | 'growth' | 'statistical' | 'revenue-driven';
  growthRate?: number;
  classCode?: string;
  normalBalance?: string;
}

export interface ForecastData {
  entries: ForecastEntry[];
  forecastPeriods: string[];
}


// Calculate new value based on dependency rule
const calculateDependentValue = (
  sourceValue: number,
  targetAccount: any,
  calculationType: string,
  value?: number,
  formula?: string
): number => {
  switch (calculationType) {
    case 'percentage':
      return sourceValue * (value || 0);
    case 'fixed':
      return value || 0;
    case 'formula':
      // Simple formula evaluation - you can expand this
      if (formula) {
        try {
          // Replace placeholders with actual values
          const evalFormula = formula
            .replace(/\{sourceValue\}/g, sourceValue.toString())
            .replace(/\{value\}/g, (value || 0).toString());
          return eval(evalFormula);
        } catch (error) {
          console.error('Formula evaluation error:', error);
          return sourceValue;
        }
      }
      return sourceValue;
    case 'cascade':
      // For cascade calculations, return the source value as is
      // The cascade logic will be handled separately
      return sourceValue;
    default:
      return sourceValue;
  }
};

// Handle cascade calculations (e.g., Retained Earnings accumulation)
const handleCascadeCalculation = (
  entries: ForecastEntry[],
  sourceAccount: string,
  sourceAccountType: string,
  currentPeriod: string,
  allPeriods: string[],
  cascadeDirection: 'forward' | 'backward'
): ForecastEntry[] => {
  const updatedEntries = [...entries];
  
  if (sourceAccount === 'Net Income' && sourceAccountType === 'NI_SUM') {
    // Handle Retained Earnings cascade
    const reEntry = updatedEntries.find(entry => 
      entry.accountName === 'Retained Earnings' && entry.accountType === 'RE_SUM'
    );
    
    if (reEntry) {
      const currentIndex = allPeriods.indexOf(currentPeriod);
      const affectedPeriods = cascadeDirection === 'forward' 
        ? allPeriods.slice(currentIndex + 1)
        : allPeriods.slice(0, currentIndex);
      
      let accumulatedRE = 0;
      
      // Get the starting RE value (last historical or previous forecasted)
      if (cascadeDirection === 'forward') {
        // Find the last value before current period
        const previousPeriods = allPeriods.slice(0, currentIndex + 1);
        for (const period of previousPeriods) {
          const historicalValue = reEntry.historical[period];
          const forecastedValue = reEntry.forecasted[period];
          if (historicalValue !== undefined) {
            accumulatedRE = historicalValue;
          } else if (forecastedValue !== undefined) {
            accumulatedRE = forecastedValue;
          }
        }
      }
      
      // Update RE for affected periods
      affectedPeriods.forEach(period => {
        const netIncomeValue = updatedEntries.find(entry => 
          entry.accountName === 'Net Income' && entry.accountType === 'NI_SUM'
        )?.forecasted[period] || 0;
        
        accumulatedRE += netIncomeValue;
        reEntry.forecasted[period] = accumulatedRE;
      });
    }
  }
  
  return updatedEntries;
};

// Main dependency calculation function
export const calculateDependencies = (
  forecastData: ForecastData,
  updatedAccountName: string,
  updatedAccountType: string,
  updatedPeriod: string,
  updatedValue: number,
  allPeriods: string[]
): ForecastData => {
  console.log(`🔄 Calculating dependencies for ${updatedAccountName} (${updatedAccountType}) = ${updatedValue} in ${updatedPeriod}`);
  
  let updatedEntries = [...forecastData.entries];
  
  // Find all accounts that depend on the updated account
  const dependentAccounts = findDependentAccounts(updatedAccountName, updatedAccountType);
  
  console.log(`📊 Found ${dependentAccounts.length} dependent accounts`);
  
  dependentAccounts.forEach(({ accountName, accountType, rule }) => {
    console.log(`🎯 Processing dependency: ${accountName} (${accountType})`);
    
    // Get affected periods
    const affectedPeriods = getAffectedPeriods(rule, updatedPeriod, allPeriods);
    console.log(`📅 Affected periods:`, affectedPeriods);
    
    // Find the target entry
    const targetEntry = updatedEntries.find(entry => 
      entry.accountName === accountName && entry.accountType === accountType
    );
    
    if (!targetEntry) {
      console.warn(`⚠️ Target entry not found: ${accountName} (${accountType})`);
      return;
    }
    
    // Process each target account in the rule
    rule.targetAccounts.forEach(targetAccount => {
      if (targetAccount.accountName === accountName && targetAccount.accountType === accountType) {
        // Handle cascade calculations separately
        if (targetAccount.calculationType === 'cascade') {
          updatedEntries = handleCascadeCalculation(
            updatedEntries,
            updatedAccountName,
            updatedAccountType,
            updatedPeriod,
            allPeriods,
            targetAccount.cascadeDirection || 'forward'
          );
        } else {
          // Handle regular calculations
          affectedPeriods.forEach(period => {
            const calculatedValue = calculateDependentValue(
              updatedValue,
              targetAccount,
              targetAccount.calculationType,
              targetAccount.value,
              targetAccount.formula
            );
            
            // Update the target entry
            const entryToUpdate = updatedEntries.find(entry => 
              entry.accountName === accountName && entry.accountType === accountType
            );
            
            if (entryToUpdate) {
              entryToUpdate.forecasted[period] = calculatedValue;
              console.log(`✅ Updated ${accountName} for ${period}: ${calculatedValue}`);
            }
          });
        }
      }
    });
  });
  
  // Recursively calculate dependencies for updated accounts
  // This ensures that changes cascade through the entire dependency chain
  dependentAccounts.forEach(({ accountName, accountType }) => {
    const entry = updatedEntries.find(e => e.accountName === accountName && e.accountType === accountType);
    if (entry) {
      const affectedPeriods = getAffectedPeriods(
        dependentAccounts.find(d => d.accountName === accountName && d.accountType === accountType)?.rule!,
        updatedPeriod,
        allPeriods
      );
      
      affectedPeriods.forEach(period => {
        const newValue = entry.forecasted[period];
        if (newValue !== undefined) {
          // Recursively calculate dependencies for this updated value
          const recursiveResult = calculateDependencies(
            { ...forecastData, entries: updatedEntries },
            accountName,
            accountType,
            period,
            newValue,
            allPeriods
          );
          updatedEntries = recursiveResult.entries;
        }
      });
    }
  });
  
  return {
    ...forecastData,
    entries: updatedEntries
  };
};

// Function to update a specific cell and trigger dependency calculations
export const updateCellWithDependencies = (
  forecastData: ForecastData,
  accountName: string,
  accountType: string,
  period: string,
  newValue: number,
  allPeriods: string[]
): ForecastData => {
  console.log(`🔄 Updating cell: ${accountName} (${accountType}) = ${newValue} for ${period}`);
  
  // First, update the specific cell
  const updatedEntries = forecastData.entries.map(entry => {
    if (entry.accountName === accountName && entry.accountType === accountType) {
      return {
        ...entry,
        forecasted: {
          ...entry.forecasted,
          [period]: newValue
        }
      };
    }
    return entry;
  });
  
  const updatedForecastData = {
    ...forecastData,
    entries: updatedEntries
  };
  
  // Then calculate dependencies
  return calculateDependencies(
    updatedForecastData,
    accountName,
    accountType,
    period,
    newValue,
    allPeriods
  );
};

// Function to get all accounts that will be affected by updating a specific account
export const getAffectedAccountsPreview = (
  accountName: string,
  accountType: string,
  period: string,
  allPeriods: string[]
): Array<{
  accountName: string;
  accountType: string;
  periods: string[];
  calculationType: string;
  description: string;
}> => {
  const dependentAccounts = findDependentAccounts(accountName, accountType);
  const affectedAccounts: Array<{
    accountName: string;
    accountType: string;
    periods: string[];
    calculationType: string;
    description: string;
  }> = [];
  
  dependentAccounts.forEach(({ accountName: targetAccount, accountType: targetType, rule }) => {
    const affectedPeriods = getAffectedPeriods(rule, period, allPeriods);
    
    rule.targetAccounts.forEach(target => {
      if (target.accountName === targetAccount && target.accountType === targetType) {
        affectedAccounts.push({
          accountName: targetAccount,
          accountType: targetType,
          periods: affectedPeriods,
          calculationType: target.calculationType,
          description: `${target.calculationType} calculation based on ${accountName}`
        });
      }
    });
  });
  
  return affectedAccounts;
}; 