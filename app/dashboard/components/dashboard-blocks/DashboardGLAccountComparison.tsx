import React, { useState, useEffect, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import { formatCurrency } from "@/lib/utils";

interface DashboardGLAccountComparisonProps {
  title?: string;
  description?: string;
  comparisonConfig?: {
    showSummary?: boolean;
    showGrowth?: boolean;
    showTrends?: boolean;
    accountsToShow?: string[];
    comparisonType?: "balance" | "change" | "percentage";
  };
}

interface GLAccountData {
  period: string;
  accounts: {
    [accountName: string]: {
      balance: number;
      change: number;
      percentage: number;
    };
  };
}

export default function DashboardGLAccountComparison({
  title = "GL Account Comparison",
  description = "General Ledger account balances and changes across the selected time period",
  comparisonConfig,
}: DashboardGLAccountComparisonProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [comparisonType, setComparisonType] = useState<
    "balance" | "change" | "percentage"
  >(comparisonConfig?.comparisonType || "balance");

  // Get all unique account names from financial data
  const allAccountNames = useMemo(() => {
    if (!financialData) return [];

    const accountNames = new Set<string>();
    Object.values(financialData).forEach((periodData) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item) => {
          if (item.account_name) {
            accountNames.add(item.account_name);
          }
        });
      }
    });

    return Array.from(accountNames).sort();
  }, [financialData]);

  // Update selected accounts when allAccountNames changes
  useEffect(() => {
    if (allAccountNames.length > 0) {
      const defaultAccounts =
        comparisonConfig?.accountsToShow || allAccountNames.slice(0, 10);
      setSelectedAccounts(defaultAccounts);
    }
  }, [allAccountNames, comparisonConfig?.accountsToShow]);

  // Generate comparison data from financial data
  const comparisonData = useMemo(() => {
    if (!financialData) return [];

    // Get all available periods and sort them chronologically
    const availablePeriods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [monthName, year] = key.split("-");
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
        const monthIndex = monthNames.indexOf(monthName.toLowerCase());
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
          return null;
        }
        const monthNumber = monthIndex + 1;
        const yearNumber = parseInt(year);
        const date = new Date(yearNumber, monthIndex);
        return { key, monthNumber, yearNumber, date };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    // Generate data for each period
    // NOTE: We cannot reference comparisonData while building it (TDZ error).
    // Track previous balances per account as we iterate forward.
    const lastBalances: Record<string, number> = {};

    return availablePeriods
      .map((period, index) => {
        if (!period) return null;

        const periodData = financialData[period.key];
        const periodLabel = period.date.toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        });

        const accounts: { [accountName: string]: any } = {};

        if (Array.isArray(periodData)) {
          periodData.forEach((item) => {
            if (
              item.account_name &&
              selectedAccounts.includes(item.account_name)
            ) {
              const balance = Math.abs(parseFloat(item.balance || 0));
              const previousBalance = lastBalances[item.account_name] || 0;
              const change = balance - previousBalance;
              const percentage =
                previousBalance > 0 ? (change / previousBalance) * 100 : 0;

              accounts[item.account_name] = {
                balance,
                change,
                percentage,
              };

              // Update last balance for next iteration
              lastBalances[item.account_name] = balance;
            }
          });
        }

        return {
          period: periodLabel,
          accounts,
        };
      })
      .filter((item) => item !== null) as GLAccountData[];
  }, [financialData, selectedAccounts]);

  // Calculate summary statistics
  const summaryStats = useMemo(() => {
    if (comparisonData.length === 0) return null;

    const stats: Record<string, any> = {};

    selectedAccounts.forEach((accountName) => {
      const balances = comparisonData
        .map((period) => period.accounts[accountName]?.balance || 0)
        .filter((balance) => balance > 0);

      if (balances.length > 0) {
        const total = balances.reduce((sum, val) => sum + val, 0);
        const average = total / balances.length;
        const max = Math.max(...balances);
        const min = Math.min(...balances);

        // Calculate growth rate (first to last period)
        const firstValue = balances[0];
        const lastValue = balances[balances.length - 1];
        const growthRate =
          firstValue > 0 ? ((lastValue - firstValue) / firstValue) * 100 : 0;

        stats[accountName] = {
          average: average.toFixed(2),
          max: max.toFixed(2),
          min: min.toFixed(2),
          growthRate: growthRate.toFixed(1),
        };
      }
    });

    return stats;
  }, [comparisonData, selectedAccounts]);

  // Handle account selection changes
  const handleAccountToggle = (accountName: string) => {
    setSelectedAccounts((prev) =>
      prev.includes(accountName)
        ? prev.filter((name) => name !== accountName)
        : [...prev, accountName]
    );
  };

  // Handle comparison type changes
  const handleComparisonTypeChange = (
    type: "balance" | "change" | "percentage"
  ) => {
    setComparisonType(type);
  };

  if (!financialData) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64">
            <p className="text-muted-foreground">
              No financial data available
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          {title}
          <div className="flex items-center space-x-2">
            {/* Comparison type selector */}
            <div className="flex space-x-1">
              {(["balance", "change", "percentage"] as const).map((type) => (
                <button
                  key={type}
                  onClick={() => handleComparisonTypeChange(type)}
                  className={`px-2 py-1 text-xs rounded ${
                    comparisonType === type
                      ? "bg-blue-100 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300"
                      : "bg-secondary dark:bg-gray-600 text-muted-foreground"
                  }`}
                >
                  {type === "balance"
                    ? "Balance"
                    : type === "change"
                    ? "Change"
                    : "Pct"}
                </button>
              ))}
            </div>
          </div>
        </CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {/* Account selection */}
        <div className="mb-4">
          <div className="text-sm font-medium mb-2">Select Accounts:</div>
          <div className="flex flex-wrap gap-2">
            {allAccountNames.map((accountName) => (
              <button
                key={accountName}
                onClick={() => handleAccountToggle(accountName)}
                className={`px-2 py-1 text-xs rounded ${
                  selectedAccounts.includes(accountName)
                    ? "bg-cyan-100 dark:bg-cyan-900/20 text-cyan-700 dark:text-cyan-300"
                    : "bg-secondary dark:bg-gray-600 text-muted-foreground"
                }`}
              >
                {accountName.length > 20
                  ? accountName.substring(0, 20) + "..."
                  : accountName}
              </button>
            ))}
          </div>
        </div>

        {summaryStats && comparisonConfig?.showSummary !== false && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
            {selectedAccounts.slice(0, 6).map((accountName) => (
              <div key={accountName} className="text-center">
                <div className="text-lg font-bold text-cyan-600">
                  {formatCurrency(
                    parseFloat(summaryStats[accountName]?.average || "0")
                  )}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {accountName.length > 15
                    ? accountName.substring(0, 15) + "..."
                    : accountName}
                </div>
              </div>
            ))}
          </div>
        )}

        {comparisonData.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Period</th>
                  {selectedAccounts.map((accountName) => (
                    <th key={accountName} className="text-right py-2">
                      {accountName.length > 15
                        ? accountName.substring(0, 15) + "..."
                        : accountName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparisonData.map((row) => (
                  <tr
                    key={row.period}
                    className="border-b hover:bg-muted"
                  >
                    <td className="py-2 font-medium">{row.period}</td>
                    {selectedAccounts.map((accountName) => {
                      const accountData = row.accounts[accountName];
                      let displayValue = 0;
                      let displayClass = "";

                      if (accountData) {
                        switch (comparisonType) {
                          case "balance":
                            displayValue = accountData.balance;
                            displayClass = "text-foreground";
                            break;
                          case "change":
                            displayValue = accountData.change;
                            displayClass =
                              accountData.change >= 0
                                ? "text-green-600 dark:text-green-400"
                                : "text-red-600 dark:text-red-400";
                            break;
                          case "percentage":
                            displayValue = accountData.percentage;
                            displayClass =
                              accountData.percentage >= 0
                                ? "text-green-600 dark:text-green-400"
                                : "text-red-600 dark:text-red-400";
                            break;
                        }
                      }

                      return (
                        <td
                          key={accountName}
                          className={`text-right py-2 ${displayClass}`}
                        >
                          {comparisonType === "percentage"
                            ? `${displayValue.toFixed(1)}%`
                            : formatCurrency(displayValue)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 text-xs text-muted-foreground text-center">
          Data from {comparisonData.length} periods across the selected time
          range
        </div>
      </CardContent>
    </Card>
  );
}
