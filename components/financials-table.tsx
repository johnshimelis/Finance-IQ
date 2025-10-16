// IncomeStatementTable.tsx
"use client";

import IncomeStatementSection from "@/app/components/blocks/sections/IncomeStatementSection";

interface IncomeStatementTableProps {
  data?: {
    items: any[];
    previousMonthItems?: any[];
    accounts?: any[];
    filterInfo?: {
      filters: any;
      columnSelections: any;
      isFiltered: boolean;
      dimensionColumns?: {
        dimensionType:
          | "accounts"
          | "classes"
          | "departments"
          | "locations"
          | "subsidiaries"
          | null;
        selectedValues: {
          id: string;
          name: string;
        }[];
      };
    };
  };
  loading?: boolean;
  error?: string | null;
  className?: string;
}

export default function IncomeStatementTable({
  data,
  loading,
  error,
  className = "",
}: IncomeStatementTableProps) {
  return (
    <IncomeStatementSection
      mode="standalone"
      data={data}
      loading={loading}
      error={error}
      className={className}
    />
  );
}
