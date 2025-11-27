import React, { useMemo } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useBoardFinanceContext } from "../../componenets/BoardFinanceContext";
import KpiResults, { KpiItem } from "@/app/components/blocks/sections/KpiResults";
import EditableContent from "@/app/components/blocks/EditableContent";
import { calculateFinancialMetrics } from "@/utils/financialCalculations";

interface DashboardKPIResultsProps {
  block?: any;
  title?: string;
  description?: string;
  onUpdate?: (block: any) => void;
}

export default function DashboardKPIResults({
  block,
  title = "KPI Results",
  description = "Comprehensive KPI metrics with sparklines and trends",
  onUpdate,
}: DashboardKPIResultsProps) {
  const { financialData } = useBoardFinanceContext();

  // Aggregate data across all periods by account_id
  const aggregatedData = useMemo(() => {
    if (!financialData) return null;

    const accountMap: Record<string, any> = {};

    Object.keys(financialData).forEach((period) => {
      const periodData = financialData[period];
      if (!periodData) return;

      periodData.forEach((item: any) => {
        const accountId = item.account_id || item.account_name;

        if (!accountMap[accountId]) {
          accountMap[accountId] = {
            ...item,
            balance: parseFloat(item.balance || 0),
          };
        } else {
          accountMap[accountId].balance += parseFloat(item.balance || 0);
        }
      });
    });

    const items = Object.values(accountMap).map((account) => ({
      ...account,
      balance: account.balance.toString(),
    }));

    return items;
  }, [financialData]);

  // Get last 12 periods for sparklines
  const last12Periods = useMemo(() => {
    if (!financialData) return [];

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

    const periods = Object.keys(financialData)
      .filter((key) => {
        const parts = key.split("-");
        return parts.length === 2 && parts[1] && !isNaN(parseInt(parts[1]));
      })
      .map((key) => {
        const [monthName, year] = key.split("-");
        const monthIndex = monthNames.indexOf(monthName.toLowerCase());
        if (monthIndex === -1 || !year || isNaN(parseInt(year))) {
          return null;
        }
        const yearNumber = parseInt(year);
        const date = new Date(yearNumber, monthIndex);
        return { key, date };
      })
      .filter((item) => item !== null)
      .sort((a, b) => a!.date.getTime() - b!.date.getTime())
      .slice(-12);

    return periods.map((p) => p!.key);
  }, [financialData]);

  // Calculate KPI items
  const kpiItems = useMemo(() => {
    if (!aggregatedData || aggregatedData.length === 0) return [];

    const metrics = calculateFinancialMetrics(aggregatedData);

    // Helper to generate sparkline for a specific metric
    const getSparkline = (
      selector: (m: ReturnType<typeof calculateFinancialMetrics>) => number
    ): number[] => {
      const values: number[] = [];
      last12Periods.forEach((periodKey) => {
        const periodData = financialData?.[periodKey];
        if (Array.isArray(periodData) && periodData.length > 0) {
          const periodMetrics = calculateFinancialMetrics(periodData);
          values.push(selector(periodMetrics));
        }
      });
      return values;
    };

    // Calculate Days Inventory Outstanding
    const dio = (m: ReturnType<typeof calculateFinancialMetrics>) =>
      m.cogs > 0 ? m.inventory / (m.cogs / 365) : 0;

    // Calculate Days Payable Outstanding
    const dpo = (m: ReturnType<typeof calculateFinancialMetrics>) =>
      m.cogs > 0 ? m.accountsPayable / (m.cogs / 365) : 0;

    // Calculate Asset Turnover
    const assetTurnover = (m: ReturnType<typeof calculateFinancialMetrics>) =>
      m.totalAssets > 0 ? m.revenue / m.totalAssets : 0;

    const kpis: KpiItem[] = [
      {
        id: "total-revenue",
        label: "TOTAL REVENUE",
        value: metrics.revenue,
        format: "currency" as const,
        sparkline: getSparkline((m) => m.revenue),
      },
      {
        id: "gross-margin",
        label: "GROSS PROFIT MARGIN (%)",
        value: parseFloat(metrics.grossProfitMargin.toFixed(2)),
        format: "percent" as const,
        sparkline: getSparkline((m) =>
          parseFloat(m.grossProfitMargin.toFixed(2))
        ),
      },
      {
        id: "npatm",
        label: "NET PROFIT AFTER TAX MARGIN",
        value: parseFloat(metrics.netProfitMargin.toFixed(2)),
        format: "percent" as const,
        sparkline: getSparkline((m) =>
          parseFloat(m.netProfitMargin.toFixed(2))
        ),
      },
      {
        id: "cash-on-hand",
        label: "CASH ON HAND",
        value: metrics.cashAndEquivalents,
        format: "currency" as const,
        sparkline: getSparkline((m) => m.cashAndEquivalents),
      },
      {
        id: "ar-days",
        label: "ACCOUNTS RECEIVABLE DAYS",
        value: metrics.arDays,
        format: "days" as const,
        sparkline: getSparkline((m) => m.arDays),
      },
      {
        id: "inventory-days",
        label: "INVENTORY DAYS",
        value: Math.round(dio(metrics) || 0),
        format: "days" as const,
        sparkline: getSparkline((m) => Math.round(dio(m) || 0)),
      },
      {
        id: "ap-days",
        label: "ACCOUNTS PAYABLE DAYS",
        value: Math.round(dpo(metrics) || 0),
        format: "days" as const,
        sparkline: getSparkline((m) => Math.round(dpo(m) || 0)),
      },
      {
        id: "asset-turnover",
        label: "ASSET TURNOVER",
        value: parseFloat(assetTurnover(metrics).toFixed(2)),
        format: "times" as const,
        decimals: 2,
        sparkline: getSparkline((m) =>
          parseFloat(assetTurnover(m).toFixed(2))
        ),
      },
    ];

    return kpis;
  }, [aggregatedData, financialData, last12Periods]);

  if (!financialData || !aggregatedData) {
    return (
      <Card className="h-full">
        <CardHeader>
          <div className="space-y-2">
            <EditableContent
              canEdit={true}
              loggedIn={true}
              initialValue={block?.title || title}
              onSave={(value: string) => {
                if (onUpdate && block) {
                  onUpdate({ ...block, title: value });
                }
              }}
              className="text-2xl font-bold text-foreground"
              isTitle={true}
              richText={false}
            />
            <EditableContent
              canEdit={true}
              loggedIn={true}
              initialValue={block?.description || description}
              onSave={(value: string) => {
                if (onUpdate && block) {
                  onUpdate({ ...block, description: value });
                }
              }}
              className="text-sm text-muted-foreground"
              isTitle={false}
              richText={false}
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            No financial data available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <div className="space-y-2">
          <EditableContent
            canEdit={true}
            loggedIn={true}
            initialValue={block?.title || title}
            onSave={(value: string) => {
              if (onUpdate && block) {
                onUpdate({ ...block, title: value });
              }
            }}
            className="text-2xl font-bold text-foreground"
            isTitle={true}
            richText={false}
          />
          <EditableContent
            canEdit={true}
            loggedIn={true}
            initialValue={block?.description || description}
            onSave={(value: string) => {
              if (onUpdate && block) {
                onUpdate({ ...block, description: value });
              }
            }}
            className="text-sm text-muted-foreground"
            isTitle={false}
            richText={false}
          />
        </div>
      </CardHeader>
      <CardContent>
        <KpiResults items={kpiItems} />
      </CardContent>
    </Card>
  );
}
