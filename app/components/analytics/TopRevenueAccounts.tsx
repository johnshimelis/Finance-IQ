"use client";

import React from "react";
import RankedBarList, { RankedBarItem } from "./RankedBarList";

export type TopRevenueAccountsProps = {
  items: RankedBarItem[];
  title?: string;
  maxItems?: number;
  className?: string;
  loading?: boolean;
  emptyText?: string;
  valueAdornment?: (item: RankedBarItem) => React.ReactNode;
};

export default function TopRevenueAccounts(props: TopRevenueAccountsProps) {
  const { title = "Top 10 Revenue Accounts", ...rest } = props;
  return <RankedBarList title={title} accent="blue" {...rest} />;
}
