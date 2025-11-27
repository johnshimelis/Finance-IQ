"use client";

import { useState, useEffect } from "react";
import BalanceSheetTable from "@/components/balance-sheet-table";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AnalysisFilterProvider } from "@/app/dashboard/board/contexts/AnalysisFilterContext";

// Example data for preview/testing
const mockBalanceSheetData = {
  items: [
    {
      account_name: "Cash",
      account_number: "1010",
      account_type: "Bank",
      balance: "150000.00",
      statement: "Balance Sheet",
    },
    {
      account_name: "Accounts Receivable",
      account_number: "1200",
      account_type: "Accounts Receivable",
      balance: "320000.50",
      statement: "Balance Sheet",
    },
    {
      account_name: "Inventory",
      account_number: "1300",
      account_type: "Inventory",
      balance: "485000.25",
      statement: "Balance Sheet",
    },
    {
      account_name: "Property & Equipment",
      account_number: "1500",
      account_type: "FixedAsset",
      balance: "750000.00",
      statement: "Balance Sheet",
    },
    {
      account_name: "Accumulated Depreciation",
      account_number: "1510",
      account_type: "FixedAsset",
      balance: "-150000.00",
      statement: "Balance Sheet",
    },
    {
      account_name: "Accounts Payable",
      account_number: "2100",
      account_type: "Accounts Payable",
      balance: "-175000.50",
      statement: "Balance Sheet",
    },
    {
      account_name: "Accrued Expenses",
      account_number: "2210",
      account_type: "OthCurrLiab",
      balance: "-48000.45",
      statement: "Balance Sheet",
    },
    {
      account_name: "Long-term Debt",
      account_number: "2500",
      account_type: "LongTermLiability",
      balance: "-450000.00",
      statement: "Balance Sheet",
    },
    {
      account_name: "Common Stock",
      account_number: "3100",
      account_type: "Equity",
      balance: "-250000.00",
      statement: "Balance Sheet",
    },
    {
      account_name: "Retained Earnings",
      account_number: "3200",
      account_type: "Equity",
      balance: "-631999.80",
      statement: "Balance Sheet",
    },
    // Income Statement items that should be filtered out
    {
      account_name: "Sales Revenue",
      account_number: "4000",
      account_type: "Income",
      balance: "-850000.00",
      statement: "Income Statement",
    },
    {
      account_name: "Cost of Goods Sold",
      account_number: "5000",
      account_type: "Expense",
      balance: "420000.00",
      statement: "Income Statement",
    },
  ],
};

export default function BalanceSheetPage() {
  const [balanceSheetData, setBalanceSheetData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [dataSource, setDataSource] = useState<"api" | "mock">("mock");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);

      try {
        if (dataSource === "api") {
          // In a real application, this would be your actual API endpoint
          const response = await fetch("/api/financials");

          if (!response.ok) {
            throw new Error(`Error fetching data: ${response.status}`);
          }

          const data = await response.json();
          setBalanceSheetData(data);
        } else {
          // Use mock data for demonstration
          setTimeout(() => {
            setBalanceSheetData(mockBalanceSheetData);
          }, 500); // Simulate API delay
        }
      } catch (err: any) {
        setError(
          err.message || "An error occurred while fetching balance sheet data"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [dataSource]);

  const toggleDataSource = (source: "api" | "mock") => {
    setDataSource(source);
  };

  return (
    <AnalysisFilterProvider>
      <div className="container mx-auto py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Balance Sheet
          </h1>
          <p className="text-muted-foreground">
            Overview of the company's assets, liabilities, and equity.
          </p>
        </div>

        <div className="mb-6">
          <Tabs defaultValue="mock" className="w-full">
            <TabsList className="mb-4">
              <TabsTrigger
                value="mock"
                onClick={() => toggleDataSource("mock")}
              >
                Sample Data
              </TabsTrigger>
              <TabsTrigger value="api" onClick={() => toggleDataSource("api")}>
                Live Data
              </TabsTrigger>
            </TabsList>

            <TabsContent value="mock" className="space-y-4">
              <BalanceSheetTable
                data={balanceSheetData}
                loading={loading}
                error={error}
              />
            </TabsContent>

            <TabsContent value="api" className="space-y-4">
              <BalanceSheetTable
                data={balanceSheetData}
                loading={loading}
                error={error}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </AnalysisFilterProvider>
  );
}
