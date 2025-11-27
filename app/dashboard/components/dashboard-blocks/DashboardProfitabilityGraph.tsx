import React, { useMemo } from "react";
import ProfitabilityGraphBlockComponent from "@/app/components/blocks/ProfitabilityGraphBlockComponent";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";

interface DashboardProfitabilityGraphProps {
  title?: string;
  description?: string;
}

// Define type for profitability metrics (matching ProfitabilityGraphBlockComponent)
interface ProfitabilityMetrics {
  revenue: number;
  variableCosts: number;
  fixedCosts: number;
  totalCosts: number;
  grossProfit: number;
  operatingProfit: number;
  grossProfitMargin: number;
  operatingProfitMargin: number;
  contributionMargin: number;
  contributionMarginRatio: number;
  variableCostsRatio: number;
}

export default function DashboardProfitabilityGraph({
  title = "Profitability Graph",
  description = "Revenue vs costs analysis",
}: DashboardProfitabilityGraphProps) {
  const { financialData } = useBoardFinanceContext();

  // Aggregate metrics across ALL periods
  const aggregatedMetrics = useMemo((): ProfitabilityMetrics | null => {
    if (!financialData || Object.keys(financialData).length === 0) {
      return null;
    }

    let totalRevenue = 0;
    let totalCOGS = 0;
    let totalExpenses = 0;
    let totalDepreciation = 0;
    let totalAmortization = 0;
    let totalInterest = 0;
    let totalTaxes = 0;

    // Aggregate across all periods
    Object.values(financialData).forEach((periodData: any) => {
      if (!Array.isArray(periodData)) return;

      periodData.forEach((item: any) => {
        const balance = Math.abs(parseFloat(item.balance || 0));
        const accountType = item.account_type?.toLowerCase() || "";
        const accountName = item.account_name?.toLowerCase() || "";

        if (accountType.includes("income")) {
          totalRevenue += balance;
        } else if (accountType.includes("cogs") || accountType.includes("cost of goods sold")) {
          totalCOGS += balance;
        } else if (accountType.includes("expense")) {
          totalExpenses += balance;

          if (accountName.includes("depreciation")) {
            totalDepreciation += balance;
          }
          if (accountName.includes("amortization")) {
            totalAmortization += balance;
          }
          if (accountName.includes("interest")) {
            totalInterest += balance;
          }
          if (accountName.includes("tax")) {
            totalTaxes += balance;
          }
        }
      });
    });

    const grossProfit = totalRevenue - totalCOGS;
    const operatingProfit = grossProfit - totalExpenses;
    const totalCosts = totalCOGS + totalExpenses;
    const variableCosts = totalCOGS; // Simplified: treating COGS as variable costs
    const fixedCosts = totalExpenses; // Simplified: treating expenses as fixed costs
    const contributionMargin = totalRevenue - variableCosts;
    const contributionMarginRatio = totalRevenue > 0 ? (contributionMargin / totalRevenue) * 100 : 0;
    const variableCostsRatio = totalRevenue > 0 ? variableCosts / totalRevenue : 0;
    const grossProfitMargin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;
    const operatingProfitMargin = totalRevenue > 0 ? (operatingProfit / totalRevenue) * 100 : 0;

    return {
      revenue: totalRevenue,
      variableCosts,
      fixedCosts,
      totalCosts,
      grossProfit,
      operatingProfit,
      grossProfitMargin,
      operatingProfitMargin,
      contributionMargin,
      contributionMarginRatio,
      variableCostsRatio,
    };
  }, [financialData]);

  if (!financialData || Object.keys(financialData).length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <p className="text-muted-foreground">No financial data available</p>
      </div>
    );
  }

  return (
    <ProfitabilityGraphBlockComponent
      mode="standalone"
      calculatedMetrics={aggregatedMetrics}
      showAllMetrics={true}
    />
  );
}
