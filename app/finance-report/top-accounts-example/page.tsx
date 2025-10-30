"use client";

import React from "react";
import TopRevenueAccounts from "@/app/components/analytics/TopRevenueAccounts";
import TopExpenseAccounts from "@/app/components/analytics/TopExpenseAccounts";

const revenue = [
  { id: "r1", name: "Grip Sales", value: 1079166 },
  { id: "r2", name: "Wallet Sales", value: 79549 },
  { id: "r3", name: "Shipping Income", value: 77931 },
  { id: "r4", name: "Stands & Mounts Sales", value: 54461 },
  { id: "r5", name: "Accessory Sales", value: 53125 },
  { id: "r6", name: "Charger Sales", value: 13400 },
  { id: "r7", name: "Kits Sales", value: 5901 },
  { id: "r8", name: "Refunds", value: 626 },
  { id: "r9", name: "Defective Allowance", value: -2818 },
  { id: "r10", name: "Income Adjustments", value: -30872 },
];

const expenses = [
  { id: "x1", name: "Wages", value: 252167 },
  { id: "x2", name: "Direct Consumer Advertising", value: 247406 },
  { id: "x3", name: "General Advertising", value: 67112 },
  { id: "x4", name: "Contractor Labor", value: 39253 },
  { id: "x5", name: "Legal Fees", value: 37120 },
  { id: "x6", name: "Software Expense", value: 35772 },
  { id: "x7", name: "Merchant Processing Fees", value: 35570 },
  { id: "x8", name: "Research & Development", value: 34978 },
  { id: "x9", name: "Rent & Lease", value: 29837 },
  { id: "x10", name: "Employee Benefits", value: 29046 },
];

export default function ReportTopAccountsExample() {
  return (
    <div className="container mx-auto grid grid-cols-1 gap-6 p-4 md:grid-cols-2">
      <TopRevenueAccounts items={revenue} />
      <TopExpenseAccounts items={expenses} />
    </div>
  );
}
