"use client";

import React, { useMemo } from "react";
import {
  FinanceDataProvider,
  type FilterGroup,
} from "@/app/finance-report/contexts/FinanceDataContext";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import {
  useAnalysisFilter,
  type DetailLevel,
} from "../../board/contexts/AnalysisFilterContext";

interface DashboardFinanceDataProviderProps {
  children: React.ReactNode;
}

/**
 * Wrapper that provides FinanceDataContext for dashboard components
 * by adapting data from BoardFinanceContext
 */
export function DashboardFinanceDataProvider({
  children,
}: DashboardFinanceDataProviderProps) {
  const { financialData, accountsData, loadingFinancialData } =
    useBoardFinanceContext();
  const { columnSelections } = useAnalysisFilter();

  // Convert AnalysisFilterContext columnSelections to FinanceDataContext format
  const initialColumns = useMemo(() => {
    return {
      balanceSheet: {
        dimensionColumns: {
          dimensionType:
            columnSelections.balanceSheet?.dimensionColumns?.dimensionType ||
            null,
          selectedValues:
            columnSelections.balanceSheet?.dimensionColumns?.selectedValues ||
            [],
        },
        detailLevel:
          (columnSelections.balanceSheet?.detailLevel as DetailLevel) ||
          "detailed",
      },
      incomeStatement: {
        dimensionColumns: {
          dimensionType:
            columnSelections.incomeStatement?.dimensionColumns?.dimensionType ||
            null,
          selectedValues:
            columnSelections.incomeStatement?.dimensionColumns
              ?.selectedValues || [],
        },
        detailLevel:
          (columnSelections.incomeStatement?.detailLevel as DetailLevel) ||
          "detailed",
      },
    };
  }, [columnSelections]);

  // Provide FinanceDataContext with data from BoardFinanceContext
  return (
    <FinanceDataProvider
      initialFinancialData={financialData}
      initialAccountsData={accountsData || null}
      skipAccountsFetch={true} // Don't fetch accounts, use from BoardFinanceContext
      initialFilters={{}}
      initialColumns={initialColumns}
    >
      {children}
    </FinanceDataProvider>
  );
}


