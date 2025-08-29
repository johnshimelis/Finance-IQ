import React, { useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import { formatCurrency } from "@/lib/utils";

interface DashboardCashFlowProps {
  title?: string;
  description?: string;
}

interface CashFlowData {
  operating: {
    netIncome: number;
    depreciation: number;
    workingCapital: number;
    total: number;
  };
  investing: {
    capitalExpenditures: number;
    investments: number;
    total: number;
  };
  financing: {
    debtIssuance: number;
    debtRepayment: number;
    dividends: number;
    total: number;
  };
  netCashFlow: number;
  beginningCash: number;
  endingCash: number;
}

export default function DashboardCashFlow({
  title = "Cash Flow Statement",
  description = "Operating, investing, and financing activities across the selected time period",
}: DashboardCashFlowProps) {
  const { financialData, selectedPeriod } = useBoardFinanceContext();

  // Calculate cash flow data across all periods
  const cashFlowData = useMemo(() => {
    if (!financialData) return null;

    // Get all available periods and sort them chronologically
    const availablePeriods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [monthName, year] = key.split("-");

        // Convert month name to month number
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

    // Aggregate data across all periods
    const aggregatedData: CashFlowData = {
      operating: { netIncome: 0, depreciation: 0, workingCapital: 0, total: 0 },
      investing: { capitalExpenditures: 0, investments: 0, total: 0 },
      financing: { debtIssuance: 0, debtRepayment: 0, dividends: 0, total: 0 },
      netCashFlow: 0,
      beginningCash: 0,
      endingCash: 0,
    };

    let previousCash = 0;

    availablePeriods.forEach((period, index) => {
      if (!period) return;

      const periodData = financialData[period.key];

      // Net Income (from Income Statement calculation)
      const periodRevenue = periodData
        .filter((item: any) => item.account_type === "Income")
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const periodCOGS = periodData
        .filter((item: any) => item.account_type === "COGS")
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const periodExpenses = periodData
        .filter((item: any) => item.account_type === "Expense")
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const periodNetIncome = periodRevenue - periodCOGS - periodExpenses;
      aggregatedData.operating.netIncome += periodNetIncome;

      // Depreciation (estimated from fixed assets)
      const periodDepreciation = periodData
        .filter(
          (item: any) =>
            item.account_type === "Expense" &&
            item.account_name?.toLowerCase().includes("depreciation")
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      aggregatedData.operating.depreciation += periodDepreciation;

      // Working Capital Changes (simplified calculation)
      const periodCurrentAssets = periodData
        .filter(
          (item: any) =>
            item.account_type === "Asset" &&
            (item.account_name?.toLowerCase().includes("cash") ||
              item.account_name?.toLowerCase().includes("receivable") ||
              item.account_name?.toLowerCase().includes("inventory"))
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const periodCurrentLiabilities = periodData
        .filter(
          (item: any) =>
            item.account_type === "Liability" &&
            item.account_name?.toLowerCase().includes("payable")
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      const periodWorkingCapital =
        periodCurrentAssets - periodCurrentLiabilities;
      aggregatedData.operating.workingCapital += periodWorkingCapital;

      // Capital Expenditures
      const periodCapEx = periodData
        .filter(
          (item: any) =>
            item.account_type === "Asset" &&
            (item.account_name?.toLowerCase().includes("equipment") ||
              item.account_name?.toLowerCase().includes("building") ||
              item.account_name?.toLowerCase().includes("vehicle"))
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      aggregatedData.investing.capitalExpenditures += periodCapEx;

      // Investments
      const periodInvestments = periodData
        .filter(
          (item: any) =>
            item.account_type === "Asset" &&
            item.account_name?.toLowerCase().includes("investment")
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      aggregatedData.investing.investments += periodInvestments;

      // Debt Issuance
      const periodDebtIssuance = periodData
        .filter(
          (item: any) =>
            item.account_type === "Liability" &&
            item.account_name?.toLowerCase().includes("loan") &&
            parseFloat(item.balance || 0) > 0
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      aggregatedData.financing.debtIssuance += periodDebtIssuance;

      // Debt Repayment
      const periodDebtRepayment = periodData
        .filter(
          (item: any) =>
            item.account_type === "Liability" &&
            item.account_name?.toLowerCase().includes("loan") &&
            parseFloat(item.balance || 0) < 0
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );
      aggregatedData.financing.debtRepayment += periodDebtRepayment;

      // Cash tracking
      const periodCash = periodData
        .filter(
          (item: any) =>
            item.account_type === "Asset" &&
            item.account_name?.toLowerCase().includes("cash")
        )
        .reduce(
          (sum: number, item: any) =>
            sum + Math.abs(parseFloat(item.balance || 0)),
          0
        );

      if (index === 0) {
        aggregatedData.beginningCash = periodCash;
      }
      if (index === availablePeriods.length - 1) {
        aggregatedData.endingCash = periodCash;
      }
    });

    // Calculate totals
    aggregatedData.operating.total =
      aggregatedData.operating.netIncome +
      aggregatedData.operating.depreciation +
      aggregatedData.operating.workingCapital;

    aggregatedData.investing.total = -(
      aggregatedData.investing.capitalExpenditures +
      aggregatedData.investing.investments
    );

    aggregatedData.financing.total =
      aggregatedData.financing.debtIssuance -
      aggregatedData.financing.debtRepayment -
      aggregatedData.financing.dividends;

    aggregatedData.netCashFlow =
      aggregatedData.operating.total +
      aggregatedData.investing.total +
      aggregatedData.financing.total;

    return aggregatedData;
  }, [financialData]);

  // Calculate period count and date range
  const periodInfo = useMemo(() => {
    if (!financialData) return null;

    const periods = Object.keys(financialData)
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
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) return null;

        const date = new Date(parseInt(year), monthIndex);
        return { key, date };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime());

    if (periods.length === 0) return null;

    const firstPeriod = periods[0]!;
    const lastPeriod = periods[periods.length - 1]!;

    return {
      count: periods.length,
      startDate: firstPeriod.date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
      endDate: lastPeriod.date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
    };
  }, [financialData]);

  if (!financialData || !cashFlowData) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center h-64">
            <p className="text-gray-500">No financial data available</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Operating Activities */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Operating Activities
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">Net Income</span>
                <span
                  className={`text-lg font-semibold ${
                    cashFlowData.operating.netIncome >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {cashFlowData.operating.netIncome >= 0 ? "" : "("}
                  {formatCurrency(Math.abs(cashFlowData.operating.netIncome))}
                  {cashFlowData.operating.netIncome >= 0 ? "" : ")"}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">
                  Depreciation & Amortization
                </span>
                <span className="text-lg font-semibold text-green-600">
                  {formatCurrency(cashFlowData.operating.depreciation)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">
                  Working Capital Changes
                </span>
                <span
                  className={`text-lg font-semibold ${
                    cashFlowData.operating.workingCapital >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {cashFlowData.operating.workingCapital >= 0 ? "" : "("}
                  {formatCurrency(
                    Math.abs(cashFlowData.operating.workingCapital)
                  )}
                  {cashFlowData.operating.workingCapital >= 0 ? "" : ")"}
                </span>
              </div>
              <div className="border-t-2 border-green-300 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-900">
                    Net Cash from Operations
                  </span>
                  <span
                    className={`text-xl font-bold ${
                      cashFlowData.operating.total >= 0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {cashFlowData.operating.total >= 0 ? "" : "("}
                    {formatCurrency(Math.abs(cashFlowData.operating.total))}
                    {cashFlowData.operating.total >= 0 ? "" : ")"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Investing Activities */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Investing Activities
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">
                  Capital Expenditures
                </span>
                <span className="text-lg font-semibold text-red-600">
                  ({formatCurrency(cashFlowData.investing.capitalExpenditures)})
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">Investments</span>
                <span className="text-lg font-semibold text-red-600">
                  ({formatCurrency(cashFlowData.investing.investments)})
                </span>
              </div>
              <div className="border-t-2 border-red-300 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-900">
                    Net Cash from Investing
                  </span>
                  <span
                    className={`text-xl font-bold ${
                      cashFlowData.investing.total >= 0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {cashFlowData.investing.total >= 0 ? "" : "("}
                    {formatCurrency(Math.abs(cashFlowData.investing.total))}
                    {cashFlowData.investing.total >= 0 ? "" : ")"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Financing Activities */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-3">
              Financing Activities
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">Debt Issuance</span>
                <span className="text-lg font-semibold text-green-600">
                  {formatCurrency(cashFlowData.financing.debtIssuance)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">
                  Debt Repayment
                </span>
                <span className="text-lg font-semibold text-red-600">
                  ({formatCurrency(cashFlowData.financing.debtRepayment)})
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">Dividends</span>
                <span className="text-lg font-semibold text-red-600">
                  ({formatCurrency(cashFlowData.financing.dividends)})
                </span>
              </div>
              <div className="border-t-2 border-blue-300 pt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-900">
                    Net Cash from Financing
                  </span>
                  <span
                    className={`text-xl font-bold ${
                      cashFlowData.financing.total >= 0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    {cashFlowData.financing.total >= 0 ? "" : "("}
                    {formatCurrency(Math.abs(cashFlowData.financing.total))}
                    {cashFlowData.financing.total >= 0 ? "" : ")"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Net Cash Flow */}
          <div className="border-t-2 border-gray-300 pt-4">
            <div className="flex justify-between items-center">
              <span className="text-xl font-bold text-gray-900">
                Net Change in Cash
              </span>
              <span
                className={`text-2xl font-bold ${
                  cashFlowData.netCashFlow >= 0
                    ? "text-green-600"
                    : "text-red-600"
                }`}
              >
                {cashFlowData.netCashFlow >= 0 ? "" : "("}
                {formatCurrency(Math.abs(cashFlowData.netCashFlow))}
                {cashFlowData.netCashFlow >= 0 ? "" : ")"}
              </span>
            </div>
          </div>

          {/* Cash Position */}
          <div className="border-t-2 border-gray-300 pt-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">
                  Beginning Cash
                </span>
                <span className="text-lg font-semibold text-blue-600">
                  {formatCurrency(cashFlowData.beginningCash)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">Ending Cash</span>
                <span className="text-lg font-semibold text-blue-600">
                  {formatCurrency(cashFlowData.endingCash)}
                </span>
              </div>
            </div>
          </div>

          {/* Summary Statistics */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-3">
              Cash Flow Summary
            </h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Operating Cash Flow:</span>
                <span
                  className={`ml-2 font-medium ${
                    cashFlowData.operating.total >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {formatCurrency(cashFlowData.operating.total)}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Investing Cash Flow:</span>
                <span
                  className={`ml-2 font-medium ${
                    cashFlowData.investing.total >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {formatCurrency(cashFlowData.investing.total)}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Financing Cash Flow:</span>
                <span
                  className={`ml-2 font-medium ${
                    cashFlowData.financing.total >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {formatCurrency(cashFlowData.financing.total)}
                </span>
              </div>
              <div>
                <span className="text-gray-600">Net Cash Flow:</span>
                <span
                  className={`ml-2 font-medium ${
                    cashFlowData.netCashFlow >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {formatCurrency(cashFlowData.netCashFlow)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
