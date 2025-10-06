import React, { useMemo } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import BalanceSheetSection from "@/app/components/blocks/sections/BalanceSheetSection";

interface DashboardBalanceSheetProps {
  title?: string;
  description?: string;
}

export default function DashboardBalanceSheet({
  title = "Balance Sheet",
  description = "Assets, liabilities and equity breakdown across the selected time period",
}: DashboardBalanceSheetProps) {
  const { financialData } = useBoardFinanceContext();

  // Aggregate data across all periods
  const aggregatedData = useMemo(() => {
    if (!financialData) return null;

    // Map to store aggregated balances by account_id
    const accountMap: Record<string, any> = {};

    // Loop through all periods and aggregate
    Object.keys(financialData).forEach(period => {
      const periodData = financialData[period];
      if (!periodData) return;

      periodData.forEach((item: any) => {
        const accountId = item.account_id || item.account_name;

        if (!accountMap[accountId]) {
          // First time seeing this account - initialize with item data
          accountMap[accountId] = {
            ...item,
            balance: parseFloat(item.balance || 0),
          };
        } else {
          // Account exists - add to balance
          accountMap[accountId].balance += parseFloat(item.balance || 0);
        }
      });
    });

    // Convert map to array and format balances back to strings
    const items = Object.values(accountMap).map(account => ({
      ...account,
      balance: account.balance.toString(),
    }));

    return { items };
  }, [financialData]);

  if (!financialData || !aggregatedData) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5">
      <BalanceSheetSection
        mode="standalone"
        data={aggregatedData}
        canEdit={true}
        title={title}
        description={description}
      />
    </div>
  );
}
