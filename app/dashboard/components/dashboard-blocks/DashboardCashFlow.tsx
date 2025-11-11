import React, { useMemo, useState, useEffect, useCallback } from "react";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import CashFlowSection from "@/app/finance-report/components/sections/CashFlowSection";
import { AnalysisFilterProvider } from "../../board/contexts/AnalysisFilterContext";
import { DashboardFinanceDataProvider } from "./DashboardFinanceDataProvider";
import { defaultReportData } from "@/app/finance-report/constants/reportTemplate";
import { type SelectedPeriod } from "@/app/finance-report/utils/financialDataService";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { formatPeriodDisplay } from "@/app/finance-report/utils/topAccountsUtils";

interface DashboardCashFlowProps {
  title?: string;
  description?: string;
  userPermissions?: {
    can_edit: boolean;
    can_view: boolean;
    can_duplicate: boolean;
    can_share: boolean;
  };
}

// Helper function to get the last month period from financialData
function getLastMonthFromFinancialData(
  financialData: { [key: string]: any[] } | null
): SelectedPeriod | null {
  if (!financialData) return null;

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

  // Get all available periods and sort chronologically
  const sortedPeriods = Object.keys(financialData)
    .filter((key) => {
      const parts = key.split("-");
      return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
    })
    .map((key) => {
      const [monthName, year] = key.split("-");
      const monthIndex = monthNames.indexOf(monthName.toLowerCase());

      if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null;

      const date = new Date(parseInt(year), monthIndex);
      return { key, date, monthIndex, year: parseInt(year) };
    })
    .filter((item) => item !== null)
    .sort((a, b) => a!.date.getTime() - b!.date.getTime());

  if (sortedPeriods.length === 0) return null;

  // Get the last period
  const lastPeriod = sortedPeriods[sortedPeriods.length - 1]!;
  const monthNum = (lastPeriod.monthIndex + 1).toString().padStart(2, "0");
  const quarter = Math.ceil((lastPeriod.monthIndex + 1) / 3) as 1 | 2 | 3 | 4;

  return {
    viewMode: "monthly" as const,
    month: monthNum,
    year: lastPeriod.year.toString(),
    endMonth: "12",
    activeQuarter: quarter,
    startMonth: monthNum,
  };
}

export default function DashboardCashFlow({
  title = "Cash Flow Statement",
  description = "Operating, investing, and financing activities across the selected time period",
  userPermissions = {
    can_edit: true,
    can_view: true,
    can_duplicate: true,
    can_share: true,
  },
}: DashboardCashFlowProps) {
  const { financialData } = useBoardFinanceContext();

  // Get last month as default period
  const defaultPeriod = useMemo(() => {
    return getLastMonthFromFinancialData(financialData);
  }, [financialData]);

  // Period selection state
  const [selectedPeriod, setSelectedPeriod] = useState<SelectedPeriod | null>(
    defaultPeriod
  );

  // Update selectedPeriod when defaultPeriod changes (e.g., when data loads)
  useEffect(() => {
    if (defaultPeriod && !selectedPeriod) {
      setSelectedPeriod(defaultPeriod);
    }
  }, [defaultPeriod, selectedPeriod]);

  // Report data state for editing
  const [reportData, setReportData] = useState(defaultReportData);

  // Handle content changes
  const handleContentChange = useCallback(
    (field: keyof typeof defaultReportData, value: string) => {
      setReportData((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  // Get available period keys
  const periodKeys = useMemo(() => {
    if (!financialData) return [];
    return Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .sort((a, b) => {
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
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
          return new Date(parseInt(y), monthNames.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      });
  }, [financialData]);

  // Get current period key
  const currentPeriodKey = useMemo(() => {
    if (!selectedPeriod) return null;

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

    const month = monthNames[parseInt(selectedPeriod.month) - 1];
    return `${month}-${selectedPeriod.year}`;
  }, [selectedPeriod]);

  // Handle period key selection
  const handlePeriodKeyChange = useCallback(
    (periodKey: string) => {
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

      const [monthName, year] = periodKey.split("-");
      const monthIndex = monthNames.indexOf(monthName.toLowerCase());
      if (monthIndex === -1) return;

      const monthNum = (monthIndex + 1).toString().padStart(2, "0");
      const quarter = Math.ceil((monthIndex + 1) / 3) as 1 | 2 | 3 | 4;

      setSelectedPeriod({
        viewMode: "monthly",
        month: monthNum,
        year,
        endMonth: "12",
        activeQuarter: quarter,
        startMonth: monthNum,
      });
    },
    []
  );

  if (!financialData || !selectedPeriod) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  const canEdit = userPermissions?.can_edit ?? true;

  return (
    <AnalysisFilterProvider>
      <DashboardFinanceDataProvider>
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow h-full p-5 group relative flex flex-col">
          {/* Period Selector Header */}
          <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <div className="flex items-center gap-4">
              {/* Period Selector */}
              <div className="flex items-center gap-2">
                <Label className="text-xs text-muted-foreground">Period:</Label>
                <Select
                  value={currentPeriodKey || periodKeys[periodKeys.length - 1]}
                  onValueChange={handlePeriodKeyChange}
                >
                  <SelectTrigger className="h-8 w-32 text-xs">
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent>
                    {periodKeys.map((k) => (
                      <SelectItem key={k} value={k}>
                        {formatPeriodDisplay(k) || k}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Cash Flow Section */}
          <div className="flex-1 overflow-auto">
            <CashFlowSection
              canEdit={canEdit}
              loggedIn={true}
              reportData={reportData}
              onContentChange={handleContentChange}
              selectedPeriod={selectedPeriod}
              onDataUpdate={undefined} // Always calculate fresh
              savedTableData={undefined} // Always calculate fresh
              savedCashFlowData={undefined} // Always calculate fresh
              permissions={userPermissions}
            />
          </div>
        </div>
      </DashboardFinanceDataProvider>
    </AnalysisFilterProvider>
  );
}
