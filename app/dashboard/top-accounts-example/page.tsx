"use client";

import React from "react";
import TopRevenueAccounts from "@/app/components/analytics/TopRevenueAccounts";
import TopExpenseAccounts from "@/app/components/analytics/TopExpenseAccounts";

const mockRevenue = [
  { id: "1", name: "Grip Sales", value: 1079166 },
  { id: "2", name: "Wallet Sales", value: 79549 },
  { id: "3", name: "Shipping Income", value: 77931 },
  { id: "4", name: "Stands & Mounts Sales", value: 54461 },
  { id: "5", name: "Accessory Sales", value: 53125 },
  { id: "6", name: "Charger Sales", value: 13400 },
  { id: "7", name: "Kits Sales", value: 5901 },
  { id: "8", name: "Refunds", value: 626 },
  { id: "9", name: "Defective Allowance", value: -2818 },
  { id: "10", name: "Income Adjustments", value: -30872 },
];

const mockExpense = [
  { id: "e1", name: "Wages", value: 252167 },
  { id: "e2", name: "Direct Consumer Advertising", value: 247406 },
  { id: "e3", name: "General Advertising", value: 67112 },
  { id: "e4", name: "Contractor Labor", value: 39253 },
  { id: "e5", name: "Legal Fees", value: 37120 },
  { id: "e6", name: "Software Expense", value: 35772 },
  { id: "e7", name: "Merchant Processing Fees", value: 35570 },
  { id: "e8", name: "Research & Development", value: 34978 },
  { id: "e9", name: "Rent & Lease", value: 29837 },
  { id: "e10", name: "Employee Benefits", value: 29046 },
];

export default function TopAccountsExamplePage() {
  return (
    <div className="container mx-auto grid grid-cols-1 gap-6 p-4 md:grid-cols-2">
      <TopRevenueAccounts items={mockRevenue} />
      <TopExpenseAccounts items={mockExpense} />
    </div>
  );
}
