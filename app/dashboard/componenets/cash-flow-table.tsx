"use client";

import { useMemo } from "react";
import { FeedbackButton } from "@/components/ui/feedback-button";
// Define the types for our data
export interface CashMovementItem {
  name: string;
  value: number;
  type: "positive" | "negative" | "summary";
  icon?: "positive" | "negative";
  isGrossProfit?: boolean;
  isEBIT?: boolean;
  isOperatingCashFlow?: boolean;
  isFreeCashFlow?: boolean;
  isNetCashFlow?: boolean;
}

export interface CashMovementsSummaryProps {
  openingBalance: {
    date: string;
    value: number;
  };
  closingBalance: {
    date: string;
    value: number;
  };
  items: CashMovementItem[];
}

export default function CashMovementsSummary({
  openingBalance,
  closingBalance: providedClosingBalance,
  items,
}: CashMovementsSummaryProps) {
  // Format currency
  const formatCurrency = (value: number) => {
    return `$${Math.abs(value).toLocaleString()}`;
  };

  // Calculate running totals and max value for scaling
  const { runningTotals, maxValue, minValue, calculatedClosingBalance } =
    useMemo(() => {
      let currentTotal = 0; // Start from zero instead of opening balance
      const totals: number[] = [currentTotal];
      let max = Math.abs(openingBalance.value);
      let min = 0;
      let netCashFlowValue = 0;

      // Calculate Gross Profit if we have Revenue and COGS
      const revenueItem = items.find((item) => item.name === "Revenue");
      const cogsItem = items.find((item) => item.name === "Cost of Goods Sold");
      const operatingExpensesItem = items.find(
        (item) => item.name === "Operating Expenses"
      );

      console.log("Cash Flow Table - Processing items:", items.length);
      console.log("Found revenue item:", !!revenueItem);
      console.log("Found COGS item:", !!cogsItem);
      console.log("Found operating expenses item:", !!operatingExpensesItem);

      if (revenueItem && cogsItem) {
        const grossProfit = revenueItem.value + cogsItem.value; // COGS is already negative, so we just add

        // Remove any existing calculated rows first
        const filteredItems = items.filter(
          (item) =>
            !item.isGrossProfit &&
            !item.isEBIT &&
            !item.isOperatingCashFlow &&
            !item.isFreeCashFlow &&
            !item.isNetCashFlow
        );

        // Find the index after COGS in the filtered items
        const cogsIndex = filteredItems.findIndex(
          (item) => item.name === "Cost of Goods Sold"
        );
        if (cogsIndex !== -1) {
          // Add Gross Profit
          filteredItems.splice(cogsIndex + 1, 0, {
            name: "Gross Profit",
            value: grossProfit,
            type: "summary",
            isGrossProfit: true,
            icon: grossProfit >= 0 ? "positive" : "negative",
          });
        }

        // Calculate and add EBIT after Operating Expenses
        if (operatingExpensesItem) {
          const ebit = grossProfit + operatingExpensesItem.value; // Operating Expenses is already negative
          const operatingExpensesIndex = filteredItems.findIndex(
            (item) => item.name === "Operating Expenses"
          );
          if (operatingExpensesIndex !== -1) {
            filteredItems.splice(operatingExpensesIndex + 1, 0, {
              name: "EBIT",
              value: ebit,
              type: "summary",
              isEBIT: true,
              icon: ebit >= 0 ? "positive" : "negative",
            });

            // Calculate Working Capital Adjustments
            const workingCapitalItems = [
              "Accounts Receivable",
              "Other Current Assets",
              "Accounts Payable",
              "Credit Card Liabilities",
              "Deferred Revenue",
              "Other Current Liabilities",
            ];

            const workingCapitalAdjustments = workingCapitalItems.reduce(
              (sum, itemName) => {
                const item = filteredItems.find((i) => i.name === itemName);
                return sum + (item?.value || 0);
              },
              0
            );

            // Calculate Operating Cash Flow
            const operatingCashFlow = ebit + workingCapitalAdjustments;

            // Add Operating Cash Flow after Other Current Liabilities
            const otherLiabilitiesIndex = filteredItems.findIndex(
              (item) => item.name === "Other Current Liabilities"
            );
            if (otherLiabilitiesIndex !== -1) {
              filteredItems.splice(otherLiabilitiesIndex + 1, 0, {
                name: "Operating Cash Flow",
                value: operatingCashFlow,
                type: "summary",
                isOperatingCashFlow: true,
                icon: operatingCashFlow >= 0 ? "positive" : "negative",
              });
            }

            // Calculate Free Cash Flow = Operating Cash Flow - (Fixed Assets + Intangible Assets + Other Non-Current Assets - Included in Other Income)
            // First, find the positions where we need to calculate from
            const operatingCashFlowItem = filteredItems.find(
              (item) => item.isOperatingCashFlow
            );

            if (operatingCashFlowItem) {
              // Find non-operating items
              const fixedAssetsItem = filteredItems.find(
                (item) => item.name === "Fixed Assets"
              );
              const intangibleAssetsItem = filteredItems.find(
                (item) => item.name === "Intangible Assets"
              );
              const includedInOtherIncomeItem = filteredItems.find(
                (item) => item.name === "Included in Other Income"
              );
              const otherNonCurrentAssetsItem = filteredItems.find(
                (item) => item.name === "Other Non-Current Assets"
              );

              let nonOperatingChanges = 0;

              if (fixedAssetsItem) nonOperatingChanges += fixedAssetsItem.value;
              if (intangibleAssetsItem)
                nonOperatingChanges += intangibleAssetsItem.value;
              if (includedInOtherIncomeItem)
                nonOperatingChanges += includedInOtherIncomeItem.value;
              if (otherNonCurrentAssetsItem)
                nonOperatingChanges += otherNonCurrentAssetsItem.value;

              const freeCashFlow =
                operatingCashFlowItem.value + nonOperatingChanges;

              // Add Free Cash Flow after Other Non-Current Assets
              const otherNonCurrentAssetsIndex = filteredItems.findIndex(
                (item) => item.name === "Other Non-Current Assets"
              );
              if (otherNonCurrentAssetsIndex !== -1) {
                filteredItems.splice(otherNonCurrentAssetsIndex + 1, 0, {
                  name: "Free Cash Flow",
                  value: freeCashFlow,
                  type: "summary",
                  isFreeCashFlow: true,
                  icon: freeCashFlow >= 0 ? "positive" : "negative",
                });
              }

              // Calculate Net Cash Flow right after adding Free Cash Flow
              const freeFlowItem = filteredItems.find(
                (item) => item.isFreeCashFlow
              );
              if (freeFlowItem) {
                // Find all financing activities
                const shortTermDebtItem = filteredItems.find(
                  (item) => item.name === "Short Term Debt"
                );
                const longTermDebtItem = filteredItems.find(
                  (item) => item.name === "Long Term Debt"
                );
                const dividendsItem = filteredItems.find(
                  (item) => item.name === "Dividends"
                );

                console.log("Found financing items:");
                console.log(
                  "- Short Term Debt:",
                  !!shortTermDebtItem,
                  shortTermDebtItem?.value
                );
                console.log(
                  "- Long Term Debt:",
                  !!longTermDebtItem,
                  longTermDebtItem?.value
                );
                console.log(
                  "- Dividends/Equity:",
                  !!dividendsItem,
                  dividendsItem?.value
                );

                // Get the values of each financing item, or 0 if not found
                const shortTermDebtValue = shortTermDebtItem
                  ? shortTermDebtItem.value
                  : 0;
                const longTermDebtValue = longTermDebtItem
                  ? longTermDebtItem.value
                  : 0;
                const dividendsValue = dividendsItem ? dividendsItem.value : 0;

                // Calculate Net Cash Flow by adding financing activities to Free Cash Flow
                const netCashFlow =
                  freeFlowItem.value +
                  shortTermDebtValue +
                  longTermDebtValue +
                  dividendsValue;

                // Store the net cash flow value for use in calculating closing balance
                netCashFlowValue = netCashFlow;

                // Add Net Cash Flow after Dividends
                const dividendsIndex = filteredItems.findIndex(
                  (item) => item.name === "Dividends"
                );
                if (dividendsIndex !== -1) {
                  filteredItems.splice(dividendsIndex + 1, 0, {
                    name: "Net Cash Flow",
                    value: netCashFlow,
                    type: "summary",
                    isNetCashFlow: true,
                    icon: netCashFlow >= 0 ? "positive" : "negative",
                  });
                } else {
                  // If Dividends not found, add after Free Cash Flow
                  const freeFlowIndex = filteredItems.findIndex(
                    (item) => item.isFreeCashFlow
                  );
                  if (freeFlowIndex !== -1) {
                    filteredItems.splice(freeFlowIndex + 1, 0, {
                      name: "Net Cash Flow",
                      value: netCashFlow,
                      type: "summary",
                      isNetCashFlow: true,
                      icon: netCashFlow >= 0 ? "positive" : "negative",
                    });
                  }
                }
              }
            }
          }
        }

        // Replace the original items array with our filtered and modified version
        items.length = 0;
        items.push(...filteredItems);
      }

      // Process items and determine the actual min/max values from the data
      items.forEach((item) => {
        if (item.type === "summary") {
          totals.push(currentTotal);
        } else {
          currentTotal += item.value;
          totals.push(currentTotal);
          max = Math.max(max, Math.abs(currentTotal));
          min = Math.min(min, currentTotal);
        }

        // Check if the individual item value should affect the range
        max = Math.max(max, Math.abs(item.value));
        min = Math.min(min, item.value);
      });

      // If we have a net cash flow value, calculate closing balance as opening balance + net cash flow
      const calculatedClosing = {
        date: providedClosingBalance.date,
        value: openingBalance.value + netCashFlowValue,
      };

      // Ensure max value is large enough to show all values in the data
      max = Math.max(
        max,
        Math.abs(openingBalance.value),
        Math.abs(calculatedClosing.value),
        ...items.map((item) => Math.abs(item.value))
      );

      // Ensure min value includes all negative values in the data
      min = Math.min(
        min,
        openingBalance.value,
        calculatedClosing.value,
        ...items.map((item) => item.value)
      );

      return {
        runningTotals: totals,
        maxValue: max,
        minValue: min,
        calculatedClosingBalance: calculatedClosing,
      };
    }, [items, openingBalance.value, providedClosingBalance.date]);

  // Use the calculated closing balance to ensure it matches opening balance + net cash flow
  const closingBalance = calculatedClosingBalance;

  // Calculate scale markers based on actual data range
  const scaleMarkers = useMemo(() => {
    const markers = [];

    // Determine if we need negative markers
    if (minValue < 0) {
      const minMarker = Math.floor(minValue / 1000) * 1000; // Round to nearest thousand below
      markers.push({ value: minMarker, label: formatCurrency(minMarker) });

      // Add a midpoint negative marker if range is large enough
      if (minMarker < -maxValue / 2) {
        markers.push({
          value: minMarker / 2,
          label: formatCurrency(minMarker / 2),
        });
      }
    }

    // Add zero marker
    markers.push({ value: 0, label: "$0" });

    // Add positive markers
    const maxMarker = Math.ceil(maxValue / 1000) * 1000; // Round to nearest thousand above

    // Add a midpoint positive marker if range is large enough
    if (maxMarker > maxValue / 2) {
      markers.push({
        value: maxMarker / 2,
        label: formatCurrency(maxMarker / 2),
      });
    }

    markers.push({ value: maxMarker, label: formatCurrency(maxMarker) });

    return markers;
  }, [maxValue, minValue]);

  return (
    <div className="font-sans w-full p-4">
      <div className="border-b border-border pb-2 mb-4 flex items-center gap-2">
        <h1 className="text-xl font-bold text-slate-700">
          CASH MOVEMENTS SUMMARY
        </h1>
        <FeedbackButton
          feedbackType="component"
          targetId="cash-flow-summary-feature"
          targetName="Cash Flow statement display and summary"
          variant="outline"
          size="sm"
          iconOnly
        />
      </div>

      <div className="space-y-2">
        {/* Opening Balance */}
        <div className="bg-[#59C1E8]/20 rounded-md p-4 flex justify-between items-center">
          <div className="text-slate-700 font-medium text-lg mr-2">
            Opening Balance - {openingBalance.date}
          </div>
          <div className="text-slate-700 font-medium text-lg">
            {formatCurrency(openingBalance.value)}
          </div>
        </div>
        {/* Chart Area */}
        <div className="relative pt-4">
          {/* Items */}
          <div className="space-y-2">
            {items.map((item, index) => {
              const previousTotal = runningTotals[index];
              const currentTotal = runningTotals[index + 1];

              // Calculate total range for the visualization
              const totalRange =
                Math.abs(scaleMarkers[0].value) +
                Math.abs(scaleMarkers[scaleMarkers.length - 1].value);

              let width = 0;
              let left = 0;

              if (item.type === "summary") {
                width = 0;
                left = 0;
              } else {
                // Calculate width as percentage of total range (always positive width)
                width = (Math.abs(item.value) / totalRange) * 100;

                // Calculate position based on the center line
                if (item.value >= 0) {
                  // Positive values start from the center (50%)
                  left = 50;
                } else {
                  // Negative values end at the center (50% - width)
                  left = 50 - width;
                }

                // Make sure width + left doesn't exceed 100%
                if (width + left > 100) {
                  width = 100 - left;
                }
              }

              return (
                <div
                  key={index}
                  className={`flex items-center h-12 ${
                    item.type === "summary"
                      ? item.isGrossProfit ||
                        item.isEBIT ||
                        item.isOperatingCashFlow ||
                        item.isFreeCashFlow ||
                        item.isNetCashFlow
                        ? item.value >= 0
                          ? "bg-[#0074C7]/10 border-t border-b border-[#0074C7]/20"
                          : "bg-[#FFC615]/10 border-t border-b border-[#FFC615]/20"
                        : "bg-secondary rounded-md"
                      : ""
                  }`}
                >
                  <div className="w-1/4 flex items-center pl-4 pr-2">
                    {item.icon && (
                      <div
                        className={`h-5 w-5 flex-shrink-0 rounded-full ${
                          item.icon === "positive"
                            ? "bg-[#0074C7]"
                            : "bg-[#FFC615]"
                        } mr-2`}
                      ></div>
                    )}
                    <span
                      className={`text-slate-700 dark:text-slate-300 ${
                        item.isGrossProfit ||
                        item.isEBIT ||
                        item.isOperatingCashFlow ||
                        item.isFreeCashFlow ||
                        item.isNetCashFlow
                          ? "font-semibold"
                          : ""
                      }`}
                    >
                      {item.name}
                    </span>
                  </div>
                  <div className="w-3/4 relative h-full">
                    {item.type === "summary" ? (
                      <div className="flex justify-center h-full items-center">
                        <div
                          className={`text-slate-700 font-medium ${
                            item.isGrossProfit ||
                            item.isEBIT ||
                            item.isOperatingCashFlow ||
                            item.isFreeCashFlow ||
                            item.isNetCashFlow
                              ? item.value >= 0
                                ? "text-[#0074C7]"
                                : "text-[#FFC615]"
                              : ""
                          }`}
                        >
                          {formatCurrency(item.value)}
                        </div>
                      </div>
                    ) : (
                      <>
                        {/* Background grid lines */}
                        <div className="absolute inset-0 flex justify-between pointer-events-none">
                          {scaleMarkers.map((_, i) => (
                            <div key={i} className="w-px h-full bg-secondary" />
                          ))}
                        </div>
                        {/* Zero line at center */}
                        <div
                          className="absolute w-px h-full bg-gray-400 pointer-events-none"
                          style={{
                            left: `50%`,
                          }}
                        />

                        <div
                          className={`absolute h-12 rounded-sm transition-all duration-300 ${
                            item.value >= 0 ? "bg-[#0074C7]" : "bg-[#FFC615]"
                          }`}
                          style={{
                            width: `${width}%`,
                            left: `${left}%`,
                          }}
                        >
                          {width >= 15 ? (
                            <div className="absolute right-2 top-1/2 transform -translate-y-1/2 text-white font-medium">
                              {item.value >= 0
                                ? formatCurrency(item.value)
                                : `-${formatCurrency(Math.abs(item.value))}`}
                            </div>
                          ) : null}
                        </div>
                        {/* If bar is too small, show value immediately at the end of the bar */}
                        {width < 15 && (
                          <div
                            className={`absolute top-1/2 -translate-y-1/2 px-2 py-0.5 rounded text-xs font-medium whitespace-nowrap ${
                              item.value >= 0
                                ? "bg-[#0074C7] text-white"
                                : "bg-[#FFC615] text-white"
                            }`}
                            style={{
                              left: `calc(${left + width}% + 4px)`, // Position after bar
                            }}
                            aria-label={
                              item.value >= 0
                                ? `Positive ${formatCurrency(item.value)}`
                                : `Negative ${formatCurrency(
                                    Math.abs(item.value)
                                  )}`
                            }
                          >
                            {item.value >= 0
                              ? formatCurrency(item.value)
                              : `-${formatCurrency(Math.abs(item.value))}`}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Closing Balance */}
        <div className="bg-[#59C1E8]/20 rounded-md p-4 flex justify-between items-center">
          <div className="text-slate-700 font-medium text-lg mr-2">
            Closing Balance - {closingBalance.date}
          </div>
          <div className="text-slate-700 font-medium text-lg">
            {formatCurrency(closingBalance.value)}
          </div>
        </div>
      </div>
    </div>
  );
}
