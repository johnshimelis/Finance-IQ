import React, { useState } from 'react'
import { 
  extractAccountNumber, 
  getStatementFromCategory, 
  calculateNetIncomeForPeriod, 
  calculateRetainedEarningsForPeriod 
} from '../utils/ForecastUtils'

// Types
interface ForecastEntry {
  accountName: string
  accountType: string
  category: string
  historical: Record<string, number> // monthYear -> value
  forecasted: Record<string, number> // monthYear -> forecasted value
  forecastMethod: 'manual' | 'growth' | 'statistical' | 'revenue-driven'
  growthRate?: number
  classCode?: string
  normalBalance?: string
}

interface ForecastData {
  entries: ForecastEntry[]
  forecastPeriods: string[] // Array of future month-year strings
}

interface UseSaveForecastDataProps {
  userId: string | null
  allFinancialData: Record<string, any[]>
  historicalPeriods: string[]
  startDate?: string | null
  endDate?: string | null
  setDataSource: React.Dispatch<React.SetStateAction<"forecast" | "loading" | "supabase" | "none">>
}

export const useSaveForecastData = ({
  userId,
  allFinancialData,
  historicalPeriods,
  startDate,
  endDate,
  setDataSource
}: UseSaveForecastDataProps) => {
  const [isSaving, setIsSaving] = useState(false)

  const saveForecastData = async (dataToSave: ForecastData) => {
    if (!userId) {
      console.error('No user ID available for saving forecast data');
      return;
    }

    setIsSaving(true)

    try {
      
      // Convert forecast data to the same structure as financial_data
      const forecastedDataInFinancialFormat: Record<string, any[]> = {};
      
      // Get all unique periods from historical and forecasted data
      const allPeriods = new Set<string>();
      
      // Add periods from forecast data
      dataToSave.entries.forEach((entry: any) => {
        Object.keys(entry.historical || {}).forEach(period => allPeriods.add(period));
        Object.keys(entry.forecasted || {}).forEach(period => allPeriods.add(period));
      });
      
      // Add periods from original allFinancialData to ensure we include all accounts
      Object.keys(allFinancialData).forEach(period => allPeriods.add(period));
      
      // Convert each period to match financial_data structure
      allPeriods.forEach(period => {
        const periodData: any[] = [];
        
        // Create a map to track which accounts we've processed
        const processedAccounts = new Set<string>();
                
        // First, add all accounts from the original allFinancialData for this period
        const originalPeriodData = allFinancialData[period];
        if (Array.isArray(originalPeriodData)) {
          originalPeriodData.forEach((item: any) => {
            // Skip Net Income and Retained Earnings as they are calculated
            if (item.account_name === 'Net Income' || item.account_name === 'Retained Earnings') {
              return;
            }
            
            // Extract account number from account name or use a default
            const accountNumber = extractAccountNumber(item.account_name)?.toString() || '0000';
            
            // Create the data structure that matches financial_data format exactly
            const savedItem = {
              links: [], // Empty array as shown in the example
              balance: item.balance,
              statement: item.statement, // Use original statement from source data
              account_name: item.account_name,
              account_type: item.account_type,
              account_number: accountNumber,
              is_historical: item.is_historical !== undefined ? item.is_historical : true // Default to historical for original data
            };
            
            periodData.push(savedItem);
            
            // Mark this account as processed
            const accountKey = `${item.account_name}-${item.account_type}`;
            processedAccounts.add(accountKey);
            
          });
        }

        // Then, add/update with forecast data entri        
        // Create a map of forecast data for quick lookup
        const forecastDataMap = new Map<string, any>();
        dataToSave.entries.forEach((entry: any) => {
          const key = `${entry.accountName}-${entry.accountType}`;
          forecastDataMap.set(key, entry);
        });
        
        // Now process ALL accounts from the original data to ensure none are missed
        if (Array.isArray(originalPeriodData)) {
          
          originalPeriodData.forEach((item: any) => {
            // Skip Net Income and Retained Earnings as they are calculated
            if (item.account_name === 'Net Income' || item.account_name === 'Retained Earnings') {
              return;
            }
            
            const accountKey = `${item.account_name}-${item.account_type}`;
            const forecastEntry = forecastDataMap.get(accountKey);
            
            // Log all accounts being processed            
            const name = item.account_name?.toLowerCase() ?? ''

            // Special debugging for problematic accounts
            if (name.toLowerCase().includes('ebit') || 
                name.toLowerCase().includes('cost of sales') ||
                name.toLowerCase().includes('cost of goods sold')) 
              {
            
              const forecastEntry = forecastDataMap.get(accountKey);
              if (forecastEntry) {
                
              } else {
              }
            }
            
            if (forecastEntry) {
              // This account has forecast data, update it
              let value = 0;
              let isHistorical = false;
              
              if (forecastEntry.historical && forecastEntry.historical[period] !== undefined) {
                value = forecastEntry.historical[period];
                isHistorical = true;
              } else if (forecastEntry.forecasted && forecastEntry.forecasted[period] !== undefined) {
                value = forecastEntry.forecasted[period];
                isHistorical = false;
              } else {
                // No forecast data for this period, keep original value
                value = parseFloat(item.balance) || 0;
                isHistorical = item.is_historical !== undefined ? item.is_historical : true;
              }
              
              // Find and update the existing entry
              const existingIndex = periodData.findIndex(existingItem => 
                existingItem.account_name === item.account_name && existingItem.account_type === item.account_type
              );
              
              if (existingIndex !== -1) {
                const oldValue = periodData[existingIndex].balance;
                periodData[existingIndex].balance = value.toString();
                periodData[existingIndex].is_historical = isHistorical;
                console.log(`    🔄 Updated: ${oldValue} → ${value} [${isHistorical ? 'HISTORICAL' : 'FORECAST'}]`);
              }
            } else {
              // This account doesn't have forecast data, ensure it's preserved as historical
              const existingIndex = periodData.findIndex(existingItem => 
                existingItem.account_name === item.account_name && existingItem.account_type === item.account_type
              );
              
              if (existingIndex !== -1) {
                // Ensure the account is marked as historical
                periodData[existingIndex].is_historical = item.is_historical !== undefined ? item.is_historical : true;
              }
            }
          });
        }
        
        // Also process any forecast entries that might not be in the original data
        dataToSave.entries.forEach((entry: any) => {
          // Get value for this period (historical or forecasted)
          let value = 0;
          let isHistorical = false;
          
          if (entry.historical && entry.historical[period] !== undefined) {
            value = entry.historical[period];
            isHistorical = true;
          } else if (entry.forecasted && entry.forecasted[period] !== undefined) {
            value = entry.forecasted[period];
            isHistorical = false;
          } else {
            // Skip if no data for this period
            return;
          }
          
          // Check if this account already exists in periodData
          const existingIndex = periodData.findIndex(item => 
            item.account_name === entry.accountName && item.account_type === entry.accountType
          );
          
          if (existingIndex === -1) {
            // This is a new account not in the original data, add it
            const accountNumber = extractAccountNumber(entry.accountName)?.toString() || '0000';
            const item = {
              links: [], // Empty array as shown in the example
              balance: value.toString(),
              statement: getStatementFromCategory(entry.category),
              account_name: entry.accountName,
              account_type: entry.accountType,
              account_number: accountNumber,
              is_historical: isHistorical
            };
            
            periodData.push(item);
          }
        });
        
        // Add Net Income and Retained Earnings entries for each period
        const netIncomeValue = calculateNetIncomeForPeriod(period, dataToSave.entries);
        const retainedEarningsValue = calculateRetainedEarningsForPeriod(period, dataToSave.entries, allPeriods);
        
        // Determine if this period is historical or forecasted based on the period itself
        // Use a more robust method to determine if a period is historical
        const isPeriodHistorical = (() => {
          // First check if it's explicitly in forecast periods
          if (dataToSave.forecastPeriods.includes(period)) {
            return false; // It's forecasted
          }
          
          // Check if it's in the original historical periods
          if (historicalPeriods.includes(period)) {
            return true; // It's historical
          }
          
          // If we can't determine, check if it has forecasted data
          const hasForecastedData = dataToSave.entries.some(entry => 
            entry.forecasted && entry.forecasted[period] !== undefined
          );
          
          return !hasForecastedData; // If no forecasted data, assume historical
        })();
        
        // Add Net Income entry
        periodData.push({
          links: [],
          balance: netIncomeValue.toString(),
          statement: "Net Income",
          account_name: "Net Income",
          account_type: "NetIncome",
          account_number: "9999",
          is_historical: isPeriodHistorical
        });
        
        // Add Retained Earnings entry
        periodData.push({
          links: [],
          balance: retainedEarningsValue.toString(),
          statement: "Retained Earnings",
          account_name: "Retained Earnings", 
          account_type: "RetainedEarnings",
          account_number: "9998",
          is_historical: isPeriodHistorical
        });
        
        console.log(`  💰 Net Income: ${netIncomeValue} [${isPeriodHistorical ? 'HISTORICAL' : 'FORECAST'}]`);
        console.log(`  📈 Retained Earnings: ${retainedEarningsValue} [${isPeriodHistorical ? 'HISTORICAL' : 'FORECAST'}]`);
        console.log(`📊 Total accounts for ${period}: ${periodData.length}`);
        
        // Summary log for this period
        const historicalCount = periodData.filter(item => item.is_historical === true).length;
        const forecastCount = periodData.filter(item => item.is_historical === false).length;
        console.log(`📊 Period ${period} Summary: ${historicalCount} historical, ${forecastCount} forecasted accounts`);
        
        forecastedDataInFinancialFormat[period] = periodData;
      });
      
      // Final validation: Check if we've preserved all critical data
      Object.keys(forecastedDataInFinancialFormat).forEach(period => {
        const savedData = forecastedDataInFinancialFormat[period];
        const originalData = allFinancialData[period];
        
        
        // Check for any missing critical accounts
        if (Array.isArray(originalData)) {
          const originalAccountNames = originalData.map(item => item.account_name);
          const savedAccountNames = savedData.map(item => item.account_name);
          
          const missingAccounts = originalAccountNames.filter(name => 
            !savedAccountNames.includes(name) && 
            name !== 'Net Income' && 
            name !== 'Retained Earnings'
          );
          
        }
      });
      
      
      const response = await fetch('/api/forecast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          forecastData: {
            company_name: 'Your Company', // This could be made configurable
            forecast_name: `Forecast ${new Date().toLocaleDateString()}`,
            forecast_description: 'Generated forecast from historical data',
            forecast_method: 'growth', // This could be made configurable
            forecast_parameters: {
              method: 'growth',
              periods: dataToSave.forecastPeriods.length
            },
            historical_start_date: startDate || '2024-01-01',
            historical_end_date: endDate || '2024-12-31',
            forecast_start_date: dataToSave.forecastPeriods[0] || '2025-01-01',
            forecast_end_date: dataToSave.forecastPeriods[dataToSave.forecastPeriods.length - 1] || '2025-12-31',
            forecast_periods: dataToSave.forecastPeriods.length,
            statement_types: ['pnl', 'balance-sheet', 'cash-flow'],
            forecasted_data: forecastedDataInFinancialFormat, // Use the converted format
            confidence_scores: null,
            accuracy_score: null,
            last_accuracy_check: null
          }
        })
      });

      const result = await response.json();
      
      if (result.success) {
        console.log('✅ Forecast data saved successfully');
        // Update the data source to indicate we now have forecast data
        setDataSource('forecast');
      } else {
        console.error('❌ Failed to save forecast data:', result.error);
      }
    } catch (error) {
      console.error('❌ Error saving forecast data:', error);
    } finally {
      setIsSaving(false)
    }
  };

  return {
    saveForecastData,
    isSaving
  }
}