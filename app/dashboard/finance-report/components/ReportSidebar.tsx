  import React, { useState, useMemo, useEffect, useCallback } from "react";
  import { usePathname } from "next/navigation";
  import { Button } from "@/components/ui/button";
  import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
  import { Badge } from "@/components/ui/badge";
  import { Input } from "@/components/ui/input";
  import { Checkbox } from "@/components/ui/checkbox";
  import { Label } from "@/components/ui/label";
  import { Switch } from "@/components/ui/switch";
  import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
  } from "@/components/ui/select";
  import {
    Plus,
    Type,
    BarChart3,
    Table,
    Calculator,
    DollarSign,
    TrendingUp,
    Target,
    Activity,
    CreditCard,
    FileBarChart,
    PieChart,
    Briefcase,
    Columns,
    Palette,
    Image,
    Scissors,
    FileSignature,
    LineChart,
    X,
    Search,
    Layers,
    Droplets,
    Package,
  Receipt,
  BarChart,
  Folder,
  ClipboardList,
    Building2,
    Calendar,
    MoreVertical,
    Info,
  } from "lucide-react";
  import { cn } from "@/lib/utils";
  import { useDateContext } from "@/app/context/DateContext";
  import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
  import { createClient } from "@/utils/supabase/client";
  import { formatCurrency } from "@/lib/utils";
  import type { SelectedPeriod } from "@/app/finance-report/utils/financialDataService";

  interface ReportSidebarProps {
    onAddBlock: (blockType: string, metricTypeOrCategory?: string) => void;
    isOpen: boolean;
    onClose: () => void;
    selectedCategory?: string;
    selectedPeriod?: SelectedPeriod | null;
  }

  // Block categories with more organized structure
  const blockCategories = {
    content: {
      label: "Content",
      icon: Type,
      color: "text-blue-600 dark:text-blue-400",
      blocks: [
        {
          type: "text",
          label: "Text Block",
          icon: Type,
          description: "Add paragraphs, headings, or rich text",
        },
        {
          type: "executiveSummary",
          label: "Executive Summary",
          icon: Briefcase,
          description: "Key highlights and overview",
        },
        {
          type: "futureOutlook",
          label: "Future Outlook",
          icon: Target,
          description: "Projections and strategic outlook",
        },
        {
          type: "banner",
          label: "Banner",
          icon: Palette,
          description: "Colored background with text",
        },
      ],
    },
    metrics: {
      label: "Financial Metrics",
      icon: Calculator,
      color: "text-green-600 dark:text-green-400",
      blocks: [
        {
          type: "metrics",
          label: "Metrics Grid",
          icon: Calculator,
          description: "Multiple financial KPIs in a grid",
        },
        {
          type: "groupedMetrics",
          label: "Financial Metrics",
          icon: BarChart3,
          description: "All metrics in one organized display",
        },
        {
          type: "metricGroup",
          label: "Metric Group",
          icon: Layers,
          description: "Grouped metrics by category",
          subOptions: [
            {
              category: "profitability",
              label: "Profitability Group",
              icon: TrendingUp,
              description: "Revenue, profit, and margin metrics",
            },
            {
              category: "efficiency",
              label: "Efficiency Group",
              icon: Activity,
              description: "Operational efficiency metrics",
            },
            {
              category: "liquidity",
              label: "Liquidity Group",
              icon: Droplets,
              description: "Cash flow and liquidity metrics",
            },

            {
              category: "growth",
              label: "Growth Group",
              icon: BarChart3,
              description: "Growth and expansion metrics",
            },
          ],
        },
        {
          type: "individualMetric",
          label: "Revenue",
          icon: DollarSign,
          description: "Total revenue from all sources",
          metricType: "revenue",
          uniqueKey: "revenue",
        },
        {
          type: "individualMetric",
          label: "Gross Profit",
          icon: Calculator,
          description: "Revenue minus cost of goods sold",
          metricType: "gross-profit",
          uniqueKey: "gross-profit",
        },
        {
          type: "individualMetric",
          label: "Operating Profit",
          icon: TrendingUp,
          description: "Gross profit minus operating expenses",
          metricType: "operating-profit",
          uniqueKey: "operating-profit",
        },
        {
          type: "individualMetric",
          label: "Profit Margin",
          icon: Target,
          description: "Net income as percentage of revenue",
          metricType: "profit-margin",
          uniqueKey: "profit-margin",
        },
        {
          type: "individualMetric",
          label: "Expense Ratio",
          icon: Activity,
          description: "Operating expenses as percentage of revenue",
          metricType: "expense-ratio",
          uniqueKey: "expense-ratio",
        },
      ],
    },
    tables: {
      label: "Financial Tables",
      icon: Table,
      color: "text-purple-600",
      blocks: [
        {
          type: "incomeStatement",
          label: "Income Statement",
          icon: FileBarChart,
          description: "Revenue and expense breakdown",
        },
        {
          type: "balanceSheet",
          label: "Balance Sheet",
          icon: FileBarChart,
          description: "Assets, liabilities and equity",
        },
        {
          type: "cashFlow",
          label: "Cash Flow",
          icon: CreditCard,
          description: "Operating, investing, financing activities",
        },
        {
          type: "quarterlyTable",
          label: "Quarterly Performance",
          icon: Table,
          description: "Period-over-period data",
        },
      ],
    },
    charts: {
      label: "Charts & Visuals",
      icon: BarChart3,
      color: "text-orange-600",
      blocks: [
        {
          type: "revenueChart",
          label: "Revenue Chart",
          icon: LineChart,
          description: "Visual revenue trends",
        },
        {
          type: "cogsChart",
          label: "COGS Chart",
          icon: Package,
          description: "Cost of goods sold trends and analysis",
        },
        {
          type: "expensesChart",
          label: "Expenses Chart",
          icon: Receipt,
          description: "Operating expenses trends and analysis",
        },
        {
          type: "profitabilityGraph",
          label: "Profitability Graph",
          icon: TrendingUp,
          description: "Revenue vs costs breakeven analysis",
        },
      ],
    },
    "gl-accounts": {
      label: "GL Accounts",
      icon: Folder,
      color: "text-amber-600",
      blocks: [
        {
          type: "glAccountChart",
          label: "GL Account Chart",
          icon: Folder,
          description:
            "Compare GL account groups from income statement, balance sheet, and chart of accounts",
        },
        {
          type: "glAccountComparison",
          label: "GL Account Comparison",
          icon: BarChart3,
          description:
            "Compare chart of accounts metrics between periods with horizontal bar charts",
        },
        {
          type: "glRevenueVsExpensesChart",
          label: "Revenue vs Expenses",
          icon: TrendingUp,
          description:
            "Pre-configured chart comparing revenue and expense trends",
        },
        {
          type: "glExpensesAnalysis",
          label: "Expenses Analysis",
          icon: Receipt,
          description:
            "Pre-configured comparison showing 6 expense categories: General Expenses, IT, G&A, Facilities, T&E, and Marketing",
        },
      ],
    },
    kpis: {
      label: "KPIs",
      icon: Target,
      color: "text-emerald-600",
      blocks: [
        {
          type: "kpiResults",
          label: "KPI Results",
          icon: Target,
          description: "Comprehensive KPI metrics with sparklines and trends",
        },
        {
          type: "kpiProfitabilityChart",
          label: "KPI Profitability Chart",
          icon: BarChart3,
          description: "Profitability metrics chart visualization only",
        },
        {
          type: "kpiProfitabilityTable",
          label: "KPI Profitability Table",
          icon: Table,
          description: "Profitability KPI cards and data table only",
        },
        {
          type: "kpiLiquidityChart",
          label: "KPI Liquidity Chart",
          icon: LineChart,
          description: "Liquidity metrics chart visualization",
        },
        {
          type: "kpiLiquidityTable",
          label: "KPI Liquidity Table",
          icon: Table,
          description: "Liquidity metrics data table",
        },
        {
          type: "kpiEfficiencyChart",
          label: "KPI Efficiency Chart",
          icon: LineChart,
          description: "Efficiency metrics chart visualization",
        },
        {
          type: "kpiEfficiencyTable",
          label: "KPI Efficiency Table",
          icon: Table,
          description: "Efficiency metrics data table",
        },
      ],
    },

    layout: {
      label: "Layout",
      icon: Columns,
      color: "text-indigo-600",
      blocks: [
        {
          type: "columnWrapper",
          label: "Columns",
          icon: Columns,
          description: "Side-by-side layout",
        },
        {
          type: "media",
          label: "Media",
          icon: Image,
          description: "Images and media content",
        },
        {
          type: "pageBreak",
          label: "Page Break",
          icon: Scissors,
          description: "Force new page in PDF",
        },
        {
          type: "footer",
          label: "Report Footer",
          icon: FileSignature,
          description: "Company info and copyright",
        },
      ],
    },
  };

  export default function ReportSidebar({
    onAddBlock,
    isOpen,
    onClose,
    selectedCategory,
    selectedPeriod,
  }: ReportSidebarProps) {
    const pathname = usePathname();
    const isNewReportPage = pathname === "/finance-report/new-report" || pathname?.startsWith("/finance-report/new-report");
    
    const [expandedCategories, setExpandedCategories] = useState<string[]>(
      Object.keys(blockCategories)
    );
    const [expandedSubOptions, setExpandedSubOptions] = useState<string[]>([
      "individualMetric",
    ]);
    const [searchQuery, setSearchQuery] = useState("");

    // FathomHQ Financial Tables State
    const [financialData, setFinancialData] = useState<{ current: any[]; previous: any[] }>({ current: [], previous: [] });
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [monthlyDropdownOpen, setMonthlyDropdownOpen] = useState(false);
    const [financialsDropdownOpen, setFinancialsDropdownOpen] = useState(false);
    const [selectedMonthly, setSelectedMonthly] = useState("Monthly");
    const [selectedFinancials, setSelectedFinancials] = useState("Financials");

    // Settings modal state
    const [openSettingsTableId, setOpenSettingsTableId] = useState<string | null>(null);
    const [chartTitle, setChartTitle] = useState("Revenue this financial year");
    const [selectedSeries, setSelectedSeries] = useState<string[]>(["Revenue"]);
    const [frequency, setFrequency] = useState("Month");
    const [dateRange, setDateRange] = useState("Current financial year · 2025");
    const [highlightCurrentPeriod, setHighlightCurrentPeriod] = useState(true);
    const [trimPeriodsWithoutResults, setTrimPeriodsWithoutResults] = useState(false);
    
    const totalSeries = 6;
    const selectedCount = selectedSeries.length;

  const { selectedInstance } = useNetSuiteInstance();
  const { year, month } = useDateContext();

  const effectiveMonth = selectedPeriod?.month ?? month;
  const effectiveYear = selectedPeriod?.year ?? year;

    // Get month abbreviation
    const getMonthAbbr = (monthNum: string) => {
      const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      return months[parseInt(monthNum) - 1] || "";
    };

    // Get previous month
    const getPreviousMonth = (currentMonth: string, currentYear: string) => {
      const monthNum = parseInt(currentMonth);
      if (monthNum === 1) {
        return { month: "12", year: String(parseInt(currentYear) - 1) };
      }
      return { month: String(monthNum - 1).padStart(2, "0"), year: currentYear };
    };

    // Fetch financial data for FathomHQ tables
  const fetchFinancialData = useCallback(async () => {
      if (!selectedInstance?.id) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const supabase = createClient();
        const { data: sessionData } = await supabase.auth.getSession();

        if (!sessionData.session) {
          setError("Authentication required");
          setIsLoading(false);
          return;
        }

        const userId = sessionData.session.user.id;
        const response = await fetch(
          `/api/financial-data?userId=${userId}&instanceId=${selectedInstance.id}`
        );
        const userData = await response.json();

        if (userData.success && userData.data?.financial_data) {
      const monthNames = [
            "january", "february", "march", "april", "may", "june",
            "july", "august", "september", "october", "november", "december",
          ];
          
          // Get current month data
      const parsedMonth = parseInt(effectiveMonth ?? "1", 10);
      const monthIndex = Number.isNaN(parsedMonth)
        ? 0
        : Math.min(Math.max(parsedMonth - 1, 0), monthNames.length - 1);
      const currentMonthKey = `${monthNames[monthIndex]}-${effectiveYear}`;
          const currentMonthData = userData.data.financial_data[currentMonthKey] || [];
          
          // Get previous month data
      const prevMonth = getPreviousMonth(effectiveMonth, effectiveYear);
      const prevParsedMonth = parseInt(prevMonth.month ?? "1", 10);
      const prevIndex = Number.isNaN(prevParsedMonth)
        ? 0
        : Math.min(Math.max(prevParsedMonth - 1, 0), monthNames.length - 1);
      const prevMonthKey = `${monthNames[prevIndex]}-${prevMonth.year}`;
          const prevMonthData = userData.data.financial_data[prevMonthKey] || [];
          
          setFinancialData({
            current: currentMonthData,
            previous: prevMonthData,
          });
        } else {
          setError("No financial data available");
        }
      } catch (err) {
        console.error("Error fetching financial data:", err);
        setError("Failed to load financial data");
      } finally {
        setIsLoading(false);
      }
  }, [selectedInstance, effectiveMonth, effectiveYear]);

    // Fetch data when tables category is selected
    useEffect(() => {
      if (selectedCategory === "tables" && isOpen) {
        fetchFinancialData();
      }
    }, [selectedCategory, isOpen, fetchFinancialData]);

    // Process Income Statement data
    const incomeStatementData = useMemo(() => {
      const current = financialData.current || [];
      const revenue = current
        .filter((item: any) => item.statement === "Income Statement" && (item.account_type === "Income" || item.account_type === "Other Income"))
        .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance || 0)), 0);
      
      const cogs = current
        .filter((item: any) => item.statement === "Income Statement" && (item.account_type === "COGS" || item.account_type === "Cost of Goods Sold"))
        .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance || 0)), 0);
      
      const expenses = current
        .filter((item: any) => item.statement === "Income Statement" && (item.account_type === "Expense" || item.account_type === "Other Expense"))
        .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance || 0)), 0);

      return { revenue, cogs, expenses };
    }, [financialData]);

    // Process Balance Sheet data
    const balanceSheetData = useMemo(() => {
      const current = financialData.current || [];
      const previous = financialData.previous || [];
      
      const getBalance = (data: any[], accountType: string) => {
        return data
          .filter((item: any) => item.statement === "Balance Sheet" && item.account_type === accountType)
          .reduce((sum: number, item: any) => sum + Math.abs(parseFloat(item.balance || 0)), 0);
      };

      const cashCurrent = getBalance(current, "Bank");
      const cashPrevious = getBalance(previous, "Bank");
      const arCurrent = getBalance(current, "Accounts Receivable");
      const arPrevious = getBalance(previous, "Accounts Receivable");
      const inventoryCurrent = getBalance(current, "Other Current Asset");
      const inventoryPrevious = getBalance(previous, "Other Current Asset");

      return {
        cash: { current: cashCurrent, previous: cashPrevious },
        ar: { current: arCurrent, previous: arPrevious },
        inventory: { current: inventoryCurrent, previous: inventoryPrevious },
      };
    }, [financialData]);

  const derivedMonth = effectiveMonth;
  const derivedYear = effectiveYear;
  const currentMonthLabel = `${getMonthAbbr(derivedMonth)} ${derivedYear.slice(-2)}`;
  const prevMonth = getPreviousMonth(derivedMonth, derivedYear);
    const previousMonthLabel = `${getMonthAbbr(prevMonth.month)} ${prevMonth.year.slice(-2)}`;

    // Close dropdowns when clicking outside (for FathomHQ interface)
    useEffect(() => {
      if (selectedCategory === "tables") {
        const handleClickOutside = (event: MouseEvent) => {
          const target = event.target as HTMLElement;
          if (!target.closest('.dropdown-container')) {
            setMonthlyDropdownOpen(false);
            setFinancialsDropdownOpen(false);
          }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
      }
    }, [selectedCategory]);

    // Auto-expand selected category
    React.useEffect(() => {
      if (selectedCategory && !expandedCategories.includes(selectedCategory)) {
        setExpandedCategories((prev) => [...prev, selectedCategory]);
      }
    }, [selectedCategory, expandedCategories]);

    const toggleCategory = (categoryKey: string) => {
      setExpandedCategories((prev) =>
        prev.includes(categoryKey)
          ? prev.filter((key) => key !== categoryKey)
          : [...prev, categoryKey]
      );
    };

    const toggleSubOptions = (blockType: string) => {
      setExpandedSubOptions((prev) =>
        prev.includes(blockType)
          ? prev.filter((key) => key !== blockType)
          : [...prev, blockType]
      );
    };

    // Filter categories and blocks based on search query and selected category
    const filteredCategories = useMemo(() => {
      let categoriesToFilter: Record<string, any> = { ...blockCategories };

      // For new-report page, show Revenue Chart directly without category wrapper
      if (isNewReportPage && categoriesToFilter.charts) {
        const revenueChartBlock = categoriesToFilter.charts.blocks.find(
          (block: any) => block.type === "revenueChart"
        );
        
        if (revenueChartBlock) {
          // Create a direct block entry without category
          categoriesToFilter = {
            ...categoriesToFilter,
            revenueChart: {
              label: "Revenue Chart",
              icon: revenueChartBlock.icon,
              color: "text-orange-600",
              blocks: [revenueChartBlock],
              isDirectBlock: true, // Flag to render without category wrapper
            },
          };
          // Remove charts category for new-report page
          delete categoriesToFilter.charts;
        }
      } else if (isNewReportPage === false && categoriesToFilter.charts) {
        // For other pages, keep charts category as normal
      }

      // First filter by selected category if specified
      if (
        selectedCategory &&
        categoriesToFilter[selectedCategory as keyof typeof categoriesToFilter]
      ) {
        categoriesToFilter = {
          [selectedCategory]:
            categoriesToFilter[selectedCategory as keyof typeof categoriesToFilter],
        };
      } else if (selectedCategory === "charts" && isNewReportPage) {
        // If charts category is selected on new-report page, show the revenueChart direct block
        if (categoriesToFilter.revenueChart) {
          categoriesToFilter = {
            revenueChart: categoriesToFilter.revenueChart,
          };
        }
      }

      // Then filter by search query
      if (!searchQuery.trim()) return categoriesToFilter;

      const filtered: Record<string, any> = {};

      Object.entries(categoriesToFilter).forEach(([categoryKey, category]) => {
        const filteredBlocks = category.blocks.filter((block: any) => {
          // Check if block matches search
          const blockMatches =
            block.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
            block.description.toLowerCase().includes(searchQuery.toLowerCase());

          // Check if any sub-options match (for individual metrics)
          const subOptionsMatch =
            "subOptions" in block && block.subOptions
              ? (block.subOptions as any[]).some((sub) =>
                  sub.label.toLowerCase().includes(searchQuery.toLowerCase())
                )
              : false;

          return blockMatches || subOptionsMatch;
        });

        // Include category if it has matching blocks or if category name matches search
        if (
          filteredBlocks.length > 0 ||
          category.label.toLowerCase().includes(searchQuery.toLowerCase())
        ) {
          filtered[categoryKey] = {
            ...category,
            blocks: filteredBlocks.length > 0 ? filteredBlocks : category.blocks,
          };
        }
      });

      return filtered;
    }, [searchQuery, selectedCategory, isNewReportPage]);

    if (!isOpen) return null;

    // Show FathomHQ interface when tables category is selected - POSITIONED NEXT TO MINI SIDEBAR
    if (selectedCategory === "tables") {
    return (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40 bg-black/50" 
            style={{ top: '64px' }}
            onClick={onClose} 
          />
          
          {/* Modal positioned next to mini sidebar, below header */}
          <div 
            className="fixed left-16 bottom-0 z-50 w-[70vw] max-w-[900px] bg-white shadow-xl flex flex-col" 
            style={{ top: '64px' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Fixed Header - Not scrollable */}
            <div className="flex-shrink-0 border-b border-gray-200 bg-white">
              {/* Main Header */}
              <div className="flex items-center justify-between px-6 py-4">
                <h1 className="text-xl font-bold text-gray-900">
                  Tables & Financials
                </h1>
                <div className="flex items-center gap-2">
                  <button
                    className="p-1.5 rounded hover:bg-gray-100 transition-colors"
                    aria-label="Search"
                  >
                    <Search className="h-4 w-4 text-gray-600" />
                  </button>
                  <button
                    onClick={onClose}
                    className="p-1.5 rounded hover:bg-gray-100 transition-colors"
                    aria-label="Close"
                  >
                    <X className="h-4 w-4 text-gray-600" />
                  </button>
                </div>
              </div>

              {/* Sub-navigation - Fixed, not scrollable */}
              <div className="px-6 pb-4 border-b border-gray-200">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>Showing</span>
                  
                  {/* Monthly Dropdown */}
                  <div className="relative dropdown-container">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMonthlyDropdownOpen(!monthlyDropdownOpen);
                        setFinancialsDropdownOpen(false);
                      }}
                      className="font-semibold text-gray-900 hover:text-gray-700 border-b-2 border-dashed border-gray-900 pb-0.5"
                      style={{ borderBottomStyle: 'dashed' }}
                    >
                      {selectedMonthly}
                    </button>
                    {monthlyDropdownOpen && (
                      <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-[100] min-w-[120px]">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedMonthly("Monthly");
                            setMonthlyDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedMonthly === "Monthly" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          Monthly
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedMonthly("Quarterly");
                            setMonthlyDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedMonthly === "Quarterly" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          Quarterly
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedMonthly("Yearly");
                            setMonthlyDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedMonthly === "Yearly" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          Yearly
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Financials Dropdown */}
                  <div className="relative dropdown-container">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setFinancialsDropdownOpen(!financialsDropdownOpen);
                        setMonthlyDropdownOpen(false);
                      }}
                      className="font-semibold text-gray-900 hover:text-gray-700 border-b-2 border-dashed border-gray-900 pb-0.5"
                      style={{ borderBottomStyle: 'dashed' }}
                    >
                      {selectedFinancials}
                    </button>
                    {financialsDropdownOpen && (
                      <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-md shadow-lg z-[100] min-w-[180px]">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFinancials("All");
                            setFinancialsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedFinancials === "All" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          All
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFinancials("Financials");
                            setFinancialsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedFinancials === "Financials" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          Financials
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFinancials("Financial Snippets");
                            setFinancialsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedFinancials === "Financial Snippets" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          Financial Snippets
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFinancials("Financial Trends");
                            setFinancialsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedFinancials === "Financial Trends" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          Financial Trends
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFinancials("Financials by Company");
                            setFinancialsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedFinancials === "Financials by Company" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          Financials by Company
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFinancials("KPIs");
                            setFinancialsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedFinancials === "KPIs" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          KPIs
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFinancials("KPI Trends");
                            setFinancialsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedFinancials === "KPI Trends" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          KPI Trends
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFinancials("KPIs by Company");
                            setFinancialsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedFinancials === "KPIs by Company" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          KPIs by Company
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFinancials("Forecasting");
                            setFinancialsDropdownOpen(false);
                          }}
                          className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-50 ${
                            selectedFinancials === "Forecasting" ? "bg-green-50 text-green-700" : "text-gray-900"
                          }`}
                        >
                          Forecasting
                        </button>
                      </div>
                    )}
                  </div>
                  
                  <span>tables</span>
                </div>
              </div>
            </div>

            {/* Scrollable Content Area - Only tables scroll */}
            <div className="flex-1 overflow-y-auto bg-gray-50">
              <div className="py-6 px-6">
                {/* Loading State */}
                {isLoading && (
                  <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                )}

                {/* Error State */}
                {error && !isLoading && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
                    <p className="font-medium">Error loading financial data</p>
                    <p className="text-sm">{error}</p>
                  </div>
                )}

                {/* Financial Tables - ALL TABLES PRESERVED */}
                {!isLoading && !error && (
                  <div className="space-y-6">
                    {/* This month - Income Statement */}
                    <div 
                      className="bg-white rounded border border-gray-200 overflow-hidden hover:shadow-md transition-all" 
                    >
                      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900">This month</h3>
                      </div>
                      
                      <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Income Statement
                        </h4>
                      </div>

                      <div 
                        className="w-full overflow-x-auto cursor-pointer"
                        onClick={() => {
                          onAddBlock("incomeStatement");
                          onClose();
                        }}
                      >
                        <table className="w-full">
                          <colgroup>
                            <col style={{ width: '30%' }} />
                            <col style={{ width: '70%' }} />
                          </colgroup>
                          <thead>
                            <tr className="border-b border-gray-200 bg-gray-50">
                              <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Account
                              </th>
                              <th className="px-8 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {currentMonthLabel}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Revenue
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>
                                {incomeStatementData.revenue === 0 ? "~" : formatCurrency(incomeStatementData.revenue)}
                              </td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Cost of Goods Sold
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>
                                {incomeStatementData.cogs === 0 ? "~" : formatCurrency(incomeStatementData.cogs)}
                              </td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Expenses
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>
                                {incomeStatementData.expenses === 0 ? "~" : formatCurrency(incomeStatementData.expenses)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* This month vs Last month - Balance Sheet */}
                    <div 
                      className="bg-white rounded border border-gray-200 overflow-hidden hover:shadow-md transition-all" 
                    >
                      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900">This month vs Last month</h3>
                      </div>
                      
                      <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Balance Sheet
                        </h4>
                      </div>

                      <div 
                        className="w-full overflow-x-auto cursor-pointer"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          console.log("🔍🔍🔍 ReportSidebar: Clicked 'This month vs Last month' Balance Sheet");
                          console.log("🔍🔍🔍 ReportSidebar: onAddBlock type:", typeof onAddBlock);
                          console.log("🔍🔍🔍 ReportSidebar: Calling onAddBlock('balanceSheet', 'lastMonth')");
                          try {
                            onAddBlock("balanceSheet", "lastMonth");
                            console.log("🔍🔍🔍 ReportSidebar: onAddBlock call completed successfully");
                          } catch (error) {
                            console.error("🔍🔍🔍 ReportSidebar: Error calling onAddBlock:", error);
                          }
                          onClose();
                        }}
                        onMouseDown={(e) => {
                          e.stopPropagation();
                        }}
                      >
                        <table className="w-full">
                          <colgroup>
                            <col style={{ width: '12%' }} />
                            <col style={{ width: '22%' }} />
                            <col style={{ width: '22%' }} />
                            <col style={{ width: '22%' }} />
                            <col style={{ width: '22%' }} />
                          </colgroup>
                          <thead>
                            <tr className="border-b border-gray-200 bg-gray-50">
                              <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Account
                              </th>
                              <th className="px-8 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {currentMonthLabel}
                              </th>
                              <th className="px-8 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {previousMonthLabel}
                              </th>
                              <th className="px-8 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Variance ($)
                              </th>
                              <th className="px-8 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Variance (%)
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Cash & Equivalents
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>
                                {balanceSheetData.cash.current === 0 ? "~" : formatCurrency(balanceSheetData.cash.current)}
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {balanceSheetData.cash.previous === 0 ? "~" : formatCurrency(balanceSheetData.cash.previous)}
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {balanceSheetData.cash.current === 0 && balanceSheetData.cash.previous === 0 ? "~" : formatCurrency(balanceSheetData.cash.current - balanceSheetData.cash.previous)}
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {(balanceSheetData.cash.current === 0 && balanceSheetData.cash.previous === 0) || balanceSheetData.cash.previous === 0 ? "~" : `${((balanceSheetData.cash.current - balanceSheetData.cash.previous) / balanceSheetData.cash.previous * 100).toFixed(1)}%`}
                              </td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Accounts Receivable
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>
                                {balanceSheetData.ar.current === 0 ? "~" : formatCurrency(balanceSheetData.ar.current)}
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {balanceSheetData.ar.previous === 0 ? "~" : formatCurrency(balanceSheetData.ar.previous)}
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {balanceSheetData.ar.current === 0 && balanceSheetData.ar.previous === 0 ? "~" : formatCurrency(balanceSheetData.ar.current - balanceSheetData.ar.previous)}
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {(balanceSheetData.ar.current === 0 && balanceSheetData.ar.previous === 0) || balanceSheetData.ar.previous === 0 ? "~" : `${((balanceSheetData.ar.current - balanceSheetData.ar.previous) / balanceSheetData.ar.previous * 100).toFixed(1)}%`}
                              </td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Inventory
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>
                                {balanceSheetData.inventory.current === 0 ? "~" : formatCurrency(balanceSheetData.inventory.current)}
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {balanceSheetData.inventory.previous === 0 ? "~" : formatCurrency(balanceSheetData.inventory.previous)}
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {balanceSheetData.inventory.current === 0 && balanceSheetData.inventory.previous === 0 ? "~" : formatCurrency(balanceSheetData.inventory.current - balanceSheetData.inventory.previous)}
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">
                                {(balanceSheetData.inventory.current === 0 && balanceSheetData.inventory.previous === 0) || balanceSheetData.inventory.previous === 0 ? "~" : `${((balanceSheetData.inventory.current - balanceSheetData.inventory.previous) / balanceSheetData.inventory.previous * 100).toFixed(1)}%`}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* This month - Cash Flow Statement */}
                    <div 
                      className="bg-white rounded border border-gray-200 overflow-hidden hover:shadow-md transition-all" 
                    >
                      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900">This month</h3>
                      </div>
                      
                      <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Cash Flow Statement
                        </h4>
                      </div>

                      <div 
                        className="w-full overflow-x-auto cursor-pointer"
                        onClick={() => {
                          onAddBlock("cashFlow");
                          onClose();
                        }}
                      >
                        <table className="w-full">
                          <colgroup>
                            <col style={{ width: '20%' }} />
                            <col style={{ width: '80%' }} />
                          </colgroup>
                          <thead>
                            <tr className="border-b border-gray-200 bg-gray-50">
                              <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Account
                              </th>
                              <th className="px-8 py-4 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {currentMonthLabel}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Net Income
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Depreciation and Amortization
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Change in Accounts Payable
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* This month + Last 3 months - Income Statement */}
                    <div 
                      className="bg-white rounded border border-gray-200 overflow-hidden hover:shadow-md transition-all" 
                    >
                      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900">This month + Last 3 months</h3>
                      </div>
                      
                      <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Income Statement
                        </h4>
                      </div>

                      <div className="w-full overflow-x-auto">
                        <table className="w-full">
                          <colgroup>
                            <col style={{ width: '14%' }} />
                            <col style={{ width: '21.5%' }} />
                            <col style={{ width: '21.5%' }} />
                            <col style={{ width: '21.5%' }} />
                            <col style={{ width: '21.5%' }} />
                          </colgroup>
                          <thead>
                            <tr className="border-b border-gray-200 bg-gray-50">
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Account
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {currentMonthLabel}
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {(() => {
                                  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                  const match = currentMonthLabel.match(/(\w+)\s+(\d+)/);
                                  if (match) {
                                    const monthName = match[1];
                                    const year = parseInt(match[2]);
                                    const monthIndex = months.findIndex(m => m === monthName);
                                    if (monthIndex >= 1) {
                                      return `${months[monthIndex - 1]} ${year}`;
                                    } else {
                                      return `${months[11]} ${year - 1}`;
                                    }
                                  }
                                  return currentMonthLabel;
                                })()}
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {(() => {
                                  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                  const match = currentMonthLabel.match(/(\w+)\s+(\d+)/);
                                  if (match) {
                                    const monthName = match[1];
                                    const year = parseInt(match[2]);
                                    const monthIndex = months.findIndex(m => m === monthName);
                                    if (monthIndex >= 2) {
                                      return `${months[monthIndex - 2]} ${year}`;
                                    } else {
                                      return `${months[10 - monthIndex]} ${year - 1}`;
                                    }
                                  }
                                  return currentMonthLabel;
                                })()}
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {(() => {
                                  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                                  const match = currentMonthLabel.match(/(\w+)\s+(\d+)/);
                                  if (match) {
                                    const monthName = match[1];
                                    const year = parseInt(match[2]);
                                    const monthIndex = months.findIndex(m => m === monthName);
                                    if (monthIndex >= 3) {
                                      return `${months[monthIndex - 3]} ${year}`;
                                    } else {
                                      return `${months[9 - monthIndex]} ${year - 1}`;
                                    }
                                  }
                                  return currentMonthLabel;
                                })()}
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Revenue
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Cost of Goods Sold
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Expenses
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* This month + YTD - Income Statement */}
                    <div 
                      className="bg-white rounded border border-gray-200 overflow-hidden hover:shadow-md transition-all" 
                    >
                      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900">This month + YTD</h3>
                      </div>
                      
                      <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Income Statement
                        </h4>
                      </div>

                      <div className="w-full overflow-x-auto">
                        <table className="w-full">
                          <colgroup>
                            <col style={{ width: '14%' }} />
                            <col style={{ width: '21.5%' }} />
                            <col style={{ width: '21.5%' }} />
                            <col style={{ width: '21.5%' }} />
                            <col style={{ width: '21.5%' }} />
                          </colgroup>
                          <thead>
                            <tr className="border-b border-gray-200 bg-gray-50">
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Account
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {currentMonthLabel}
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Sep 24
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                YTD
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                YTD last year
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Revenue
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Cost of Goods Sold
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Expenses
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* This month vs budget - Income Statement */}
                    <div 
                      className="bg-white rounded border border-gray-200 overflow-hidden hover:shadow-md transition-all" 
                    >
                      <div className="px-6 py-4 border-b border-gray-200 bg-white flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900">This month vs budget</h3>
                      </div>
                      
                      <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Income Statement
                        </h4>
                      </div>

                      <div className="w-full overflow-x-auto">
                        <table className="w-full">
                          <colgroup>
                            <col style={{ width: '14%' }} />
                            <col style={{ width: '21.5%' }} />
                            <col style={{ width: '21.5%' }} />
                            <col style={{ width: '21.5%' }} />
                            <col style={{ width: '21.5%' }} />
                          </colgroup>
                          <thead>
                            <tr className="border-b border-gray-200 bg-gray-50">
                              <th className="px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Account
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                {currentMonthLabel}
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Budget Variance ($)
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                2025 (YTD)
                              </th>
                              <th className="px-6 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Budget Variance ($)
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Revenue
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Cost of Goods Sold
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Expenses
                              </td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900 font-medium" style={{ backgroundColor: '#e6f2ff' }}>~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                              <td className="px-8 py-4 whitespace-nowrap text-sm text-right text-gray-900">~</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Adjustments Section */}
                    <div 
                      className="bg-white rounded border border-gray-200 overflow-hidden cursor-pointer hover:shadow-md transition-all" 
                    >
                      <div className="px-6 py-4 border-b border-gray-200 bg-white">
                        <h3 className="text-sm font-semibold text-gray-900">Adjustments</h3>
                      </div>
                      
                      <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                        <h4 className="text-xs font-bold text-gray-700 uppercase tracking-wide">
                          Adjustment Name
                        </h4>
                      </div>

                      <div className="w-full overflow-x-auto">
                        <table className="w-full">
                          <colgroup>
                            <col style={{ width: '100%' }} />
                          </colgroup>
                          <thead>
                            <tr className="border-b border-gray-200 bg-gray-50">
                              <th className="px-8 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider whitespace-nowrap">
                                Adjustment Name
                              </th>
                            </tr>
                          </thead>
                          <tbody className="bg-white divide-y divide-gray-200">
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Account 1
                              </td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Account 2
                              </td>
                            </tr>
                            <tr className="hover:bg-gray-50">
                              <td className="px-8 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                Account 3
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Settings Modal - Slides in from right */}
          {openSettingsTableId && (
            <>
              {/* Backdrop */}
              <div 
                className="fixed inset-0 bg-black/50" 
                style={{ top: '64px', zIndex: 60 }}
                onClick={() => setOpenSettingsTableId(null)} 
              />
              
              {/* Settings Modal positioned on the right */}
              <div 
                className="fixed right-0 bottom-0 bg-white shadow-2xl flex flex-col border-l border-gray-200" 
                style={{ top: '64px', zIndex: 70, width: '400px' }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Fixed Header */}
                <div className="flex-shrink-0 border-b border-gray-200 bg-white px-6 py-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-gray-900">Edit component</h2>
                    <button
                      onClick={() => setOpenSettingsTableId(null)}
                      className="h-6 w-6 p-0 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded transition-colors flex items-center justify-center"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Scrollable Content Area */}
                <div className="flex-1 overflow-y-auto">
                  <div className="px-6 py-6 space-y-6">
                    {/* Chart title section */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-gray-900">Chart title</h3>
                      <Input
                        type="text"
                        placeholder="Revenue this financial year"
                        value={chartTitle}
                        onChange={(e) => setChartTitle(e.target.value)}
                        className="w-full"
                      />
                    </div>

                    {/* Series section */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900">Series</h3>
                        <span className="text-sm text-gray-500">{selectedCount} of {totalSeries} selected</span>
                      </div>
                      <div className="space-y-2">
                        {selectedSeries.map((series) => (
                          <div key={series} className="flex items-center justify-between p-3 border border-gray-200 rounded-md bg-white">
                            <span className="text-sm text-gray-900 font-medium">{series}</span>
                            <div className="flex items-center gap-2">
                              <div className="h-3 w-3 rounded bg-green-500 flex-shrink-0"></div>
                              <BarChart3 className="h-4 w-4 text-gray-400" />
                              <BarChart3 className="h-5 w-5 text-gray-400" />
                              <button className="p-1 hover:bg-gray-100 rounded">
                                <MoreVertical className="h-4 w-4 text-gray-400" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <button className="text-sm text-green-600 border-b border-dashed border-green-600 pb-0.5 hover:text-green-700">
                        Add or remove variables
                      </button>
                    </div>

                    {/* Frequency of results section */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-gray-900">Frequency of results</h3>
                      <Select value={frequency} onValueChange={setFrequency}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Month" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Month">Month</SelectItem>
                          <SelectItem value="Quarter">Quarter</SelectItem>
                          <SelectItem value="Year">Year</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Date range section */}
                    <div className="space-y-3">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-gray-900">Date range</h3>
                        <Info className="h-4 w-4 text-gray-400" />
                      </div>
                      <Select value={dateRange} onValueChange={setDateRange}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Current financial year · 2025" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Current financial year · 2025">Current financial year · 2025</SelectItem>
                          <SelectItem value="Last financial year · 2024">Last financial year · 2024</SelectItem>
                          <SelectItem value="Custom range">Custom range</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Options section */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-gray-900">Options</h3>
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          id="highlight-current-period"
                          checked={highlightCurrentPeriod}
                          onCheckedChange={(checked) => setHighlightCurrentPeriod(checked as boolean)}
                        />
                        <Label 
                          htmlFor="highlight-current-period" 
                          className="text-sm text-gray-700 cursor-pointer"
                        >
                          Highlight the current period
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Checkbox 
                          id="trim-periods"
                          checked={trimPeriodsWithoutResults}
                          onCheckedChange={(checked) => setTrimPeriodsWithoutResults(checked as boolean)}
                        />
                        <Label 
                          htmlFor="trim-periods" 
                          className="text-sm text-gray-700 cursor-pointer"
                        >
                          Trim periods without results
                        </Label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Fixed Footer with Action Buttons */}
                <div className="flex-shrink-0 border-t border-gray-200 bg-white px-6 py-4">
                  <div className="flex gap-3">
                    <Button
                      onClick={() => {
                        // Handle save changes
                        setOpenSettingsTableId(null);
                      }}
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white font-medium"
                    >
                      Save changes
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setOpenSettingsTableId(null)}
                      className="flex-1 border-gray-300 text-gray-900 hover:bg-gray-50"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      );
    }

    // Normal sidebar for other categories
    return (
      <div className="w-full bg-white h-full flex flex-col">
        {/* Header */}
        <div className="px-4 py-3 border-b border-border bg-muted">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground">Components</h3>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground hover:bg-secondary"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Search Input */}
          <div className="relative mt-3">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 h-8 text-sm border-border bg-white focus:border-blue-500 focus:ring-blue-500"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSearchQuery("")}
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 text-muted-foreground hover:text-muted-foreground"
              >
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        </div>

        {/* Categories */}
        <div className="flex-1 overflow-y-auto p-3">
          {searchQuery && Object.keys(filteredCategories).length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Search className="h-6 w-6 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No components found</p>
              <p className="text-xs text-muted-foreground mt-1">
                Try a different search term
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {Object.entries(filteredCategories).map(
                ([categoryKey, category]) => {
                  const CategoryIcon = category.icon;
                  const isExpanded = expandedCategories.includes(categoryKey);

                  return (
                    <div
                      key={categoryKey}
                      className="border border-gray-100 rounded-lg overflow-hidden bg-white"
                    >
                      <button
                        onClick={() => toggleCategory(categoryKey)}
                        className="w-full p-3 flex items-center justify-between hover:bg-muted transition-colors text-left"
                      >
                        <div className="flex items-center gap-3">
                          <CategoryIcon
                            className={cn("h-4 w-4", category.color)}
                          />
                          <span className="text-base font-semibold text-foreground">
                            {category.label}
                          </span>
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="border-t border-gray-100 bg-muted">
                          <div className="space-y-1 p-2">
                            {category.blocks.map((block: any) => {
                              const BlockIcon = block.icon;
                              const hasSubOptions =
                                "subOptions" in block && block.subOptions;
                              const isSubExpanded = expandedSubOptions.includes(
                                block.type
                              );
                              const blockKey = block.uniqueKey || block.type;

                              return (
                                <div key={blockKey}>
                                  <div className="flex items-center">
                                    <button
                                      onClick={() => {
                                        if (hasSubOptions) {
                                          // Auto-expand sub-options when clicking
                                          if (
                                            !expandedSubOptions.includes(
                                              block.type
                                            )
                                          ) {
                                            setExpandedSubOptions((prev) => [
                                              ...prev,
                                              block.type,
                                            ]);
                                          }
                                        } else {
                                          // When Income Statement is clicked, add all three financial statement tables
                                          // The handleAddBlock function in FinanceReportView will handle creating all three
                                          if (block.type === "incomeStatement") {
                                            // Only call incomeStatement - handleAddBlock will create all three
                                            onAddBlock("incomeStatement");
                                          } else {
                                            // For other blocks, add normally
                                          onAddBlock(
                                            block.type,
                                            block.metricType
                                          );
                                          }
                                        }
                                      }}
                                      className="flex-1 flex items-center justify-start p-2 hover:bg-white rounded text-left transition-colors"
                                    >
                                      <BlockIcon className="h-4 w-4 mr-3 text-muted-foreground" />
                                      <div className="flex-1 min-w-0">
                                        <div className="text-base font-semibold text-foreground">
                                          {block.label}
                                        </div>
                                        <div className="text-sm text-muted-foreground truncate leading-snug">
                                          {block.description.length > 35
                                            ? `${block.description.substring(
                                                0,
                                                35
                                              )}...`
                                            : block.description}
                                        </div>
                                      </div>
                                    </button>
                                  </div>

                                  {/* Sub-options for individual metrics */}
                                  {hasSubOptions && isSubExpanded && (
                                    <div className="ml-6 mt-1 space-y-1 border-l border-border pl-3">
                                      {(block as any).subOptions.map(
                                        (subOption: any) => {
                                          const SubIcon = subOption.icon;
                                          return (
                                            <button
                                              key={
                                                subOption.metricType ||
                                                subOption.category
                                              }
                                              onClick={() =>
                                                onAddBlock(
                                                  block.type,
                                                  subOption.metricType ||
                                                    subOption.category
                                                )
                                              }
                                              className="w-full flex items-center justify-between p-2 hover:bg-white rounded text-left transition-colors group"
                                            >
                                              <div className="flex items-center flex-1 min-w-0">
                                                <SubIcon className="h-4 w-4 mr-3 text-muted-foreground" />
                                                <span className="text-sm text-foreground truncate font-medium">
                                                  {subOption.label}
                                                </span>
                                              </div>
                                            </button>
                                          );
                                        }
                                      )}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-gray-100 bg-white">
          <div className="text-xs text-muted-foreground text-center">
            Click components to add them to your report
          </div>
        </div>
      </div>
    );
  }