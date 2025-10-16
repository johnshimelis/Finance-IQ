// BalanceSheetTable.tsx
"use client";

import BalanceSheetSection from "@/app/components/blocks/sections/BalanceSheetSection";

interface BalanceSheetTableProps {
  data?: {
    items: any[];
    previousMonthItems?: any[];
    accounts?: any[];
    filterInfo?: {
      filters: any;
      columnSelections: any;
      isFiltered: boolean;
    };
  };
  loading?: boolean;
  error?: string | null;
  className?: string;
}

export default function BalanceSheetTable({
  data,
  loading,
  error,
  className = "",
}: BalanceSheetTableProps) {
  return (
    <BalanceSheetSection
      mode="standalone"
      showExportButtons={true}
      data={data}
      loading={loading}
      error={error}
      className={className}
    />
  );
}
