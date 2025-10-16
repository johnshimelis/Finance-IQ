// components/CashFlowStatement.tsx
"use client";

import CashFlowSection from "@/app/components/blocks/sections/CashFlowSection";

interface CashFlowStatementProps {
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

export default function CashFlowStatement({
  data,
  loading,
  error,
  className = "",
}: CashFlowStatementProps) {
  return (
    <CashFlowSection
      mode="standalone"
      data={data}
      loading={loading}
      error={error}
      className={className}
    />
  );
}
