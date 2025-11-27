            "use client";

            import React, { useMemo } from "react";
            import { formatCurrency } from "@/lib/utils";
            import { cn } from "@/lib/utils";

            interface FinancialsByCompanyTableProps {
            data: any[];
            title: string;
            period?: string;
            className?: string;
            }

            interface CompanyData {
            [companyName: string]: {
                revenue: number;
                cogs: number;
                expenses: number;
                netIncome: number;
            };
            }

            export default function FinancialsByCompanyTable({
            data,
            title,
            period,
            className,
            }: FinancialsByCompanyTableProps) {
            // Group data by company/subsidiary and calculate totals
            const companyData = useMemo(() => {
                const grouped: CompanyData = {};
                let totalRevenue = 0;
                let totalCOGS = 0;
                let totalExpenses = 0;
                let totalNetIncome = 0;

                // Process income statement data
                data.forEach((item) => {
                if (item.statement !== "Income Statement") return;

                const companyName =
                    item.subsidiary_name || item.subsidiary || item.Subsidiary || "Other";
                const balance = parseFloat(item.balance || item.amount || 0) || 0;
                const accountType = item.account_type || item.accounttype || "";

                if (!grouped[companyName]) {
                    grouped[companyName] = {
                    revenue: 0,
                    cogs: 0,
                    expenses: 0,
                    netIncome: 0,
                    };
                }

                // Categorize by account type - handle normal balance for proper sign
                // Income accounts have Credit normal balance, so positive balance = revenue
                // COGS and Expenses have Debit normal balance, so positive balance = expense
                if (accountType === "Income" || accountType === "Other Income") {
                    // Income is typically credit balance, so positive = revenue
                    const revenueAmount = Math.abs(balance);
                    grouped[companyName].revenue += revenueAmount;
                    totalRevenue += revenueAmount;
                } else if (accountType === "COGS" || accountType === "Cost of Goods Sold") {
                    // COGS is debit balance, so positive = expense
                    const cogsAmount = Math.abs(balance);
                    grouped[companyName].cogs += cogsAmount;
                    totalCOGS += cogsAmount;
                } else if (
                    accountType === "Expense" ||
                    accountType === "Other Expense"
                ) {
                    // Expenses are debit balance, so positive = expense
                    const expenseAmount = Math.abs(balance);
                    grouped[companyName].expenses += expenseAmount;
                    totalExpenses += expenseAmount;
                }
                });

                // Calculate net income for each company
                Object.keys(grouped).forEach((company) => {
                grouped[company].netIncome =
                    grouped[company].revenue - grouped[company].cogs - grouped[company].expenses;
                totalNetIncome += grouped[company].netIncome;
                });

                return {
                companies: grouped,
                totals: {
                    revenue: totalRevenue,
                    cogs: totalCOGS,
                    expenses: totalExpenses,
                    netIncome: totalNetIncome,
                },
                };
            }, [data]);

            const companies = Object.keys(companyData.companies);
            const hasData = companies.length > 0;

            return (
                <div
                className={cn(
                    "bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden",
                    className
                )}
                >
        {/* Table Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-white">
            <h3 className="text-base font-semibold text-gray-900">{title}</h3>
        </div>

        {/* Income Statement Label */}
        <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
            <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
            Income Statement
            </h4>
        </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full">
                    <thead>
                        <tr className="border-b border-gray-200 bg-gray-50">
                        <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                            Account
                        </th>
                        {companies.map((company) => (
                            <th
                            key={company}
                            className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider min-w-[120px]"
                            >
                            <div className="truncate max-w-[150px]" title={company}>
                                {company.length > 20
                                ? `${company.substring(0, 17)}...`
                                : company}
                            </div>
                            </th>
                        ))}
                        <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider bg-gray-100 min-w-[120px]">
                            Total
                        </th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                {/* Revenue Row */}
                <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    Revenue
                </td>
                {companies.map((company) => (
                    <td
                    key={`revenue-${company}`}
                    className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900"
                    >
                    {companyData.companies[company].revenue === 0 ? "~" : formatCurrency(companyData.companies[company].revenue)}
                    </td>
                ))}
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-900 bg-gray-50">
                    {companyData.totals.revenue === 0 ? "~" : formatCurrency(companyData.totals.revenue)}
                </td>
                </tr>

                {/* Cost of Goods Sold Row */}
                <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    Cost of Goods
                </td>
                {companies.map((company) => (
                    <td
                    key={`cogs-${company}`}
                    className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900"
                    >
                    {companyData.companies[company].cogs === 0 ? "~" : formatCurrency(companyData.companies[company].cogs)}
                    </td>
                ))}
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-900 bg-gray-50">
                    {companyData.totals.cogs === 0 ? "~" : formatCurrency(companyData.totals.cogs)}
                </td>
                </tr>

                {/* Expenses Row */}
                <tr className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    Expenses
                </td>
                {companies.map((company) => (
                    <td
                    key={`expenses-${company}`}
                    className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900"
                    >
                    {companyData.companies[company].expenses === 0 ? "~" : formatCurrency(companyData.companies[company].expenses)}
                    </td>
                ))}
                <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-semibold text-gray-900 bg-gray-50">
                    {companyData.totals.expenses === 0 ? "~" : formatCurrency(companyData.totals.expenses)}
                </td>
                </tr>

                        {/* Net Income Row - Total */}
                        <tr className="border-t-2 border-gray-300 bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">
                            Net Income
                        </td>
                        {companies.map((company) => (
                            <td
                            key={`netincome-${company}`}
                            className={cn(
                                "px-6 py-4 whitespace-nowrap text-sm text-right font-semibold",
                                companyData.companies[company].netIncome >= 0
                                ? "text-gray-900"
                                : "text-red-600"
                            )}
                            >
                            {formatCurrency(companyData.companies[company].netIncome)}
                            </td>
                        ))}
                        <td
                            className={cn(
                            "px-6 py-4 whitespace-nowrap text-sm text-right font-bold bg-gray-100",
                            companyData.totals.netIncome >= 0
                                ? "text-gray-900"
                                : "text-red-600"
                            )}
                        >
                            {formatCurrency(companyData.totals.netIncome)}
                        </td>
                        </tr>
                    </tbody>
                    </table>
                </div>

                {/* Empty State */}
                {!hasData && (
                    <div className="px-6 py-12 text-center">
                    <p className="text-sm text-gray-500">
                        No financial data available for the selected period.
                    </p>
                    </div>
                )}
                </div>
            );
            }

