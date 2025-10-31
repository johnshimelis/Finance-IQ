"use client";

import React from "react";
import RankedBarList, { RankedBarItem } from "./RankedBarList";

export type TopExpenseAccountsProps = {
  items: RankedBarItem[];
  title?: string;
  maxItems?: number;
  className?: string;
  loading?: boolean;
  emptyText?: string;
  valueAdornment?: (item: RankedBarItem) => React.ReactNode;
};

export default function TopExpenseAccounts(props: TopExpenseAccountsProps) {
  const { title = "Top 10 Expense Accounts", ...rest } = props;
  return <RankedBarList title={title} accent="red" {...rest} />;
}
