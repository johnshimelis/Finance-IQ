import React, { useState, useMemo } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
} from "lucide-react";
import { cn } from "@/lib/utils";

interface ReportSidebarProps {
  onAddBlock: (blockType: string, metricTypeOrCategory?: string) => void;
  isOpen: boolean;
  onClose: () => void;
  selectedCategory?: string;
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
      {
        type: "revenueAnalysis",
        label: "Revenue Analysis",
        icon: TrendingUp,
        description:
          "Revenue analysis with KPIs, charts, and account breakdown",
      },
    ],
  },
  "gl-accounts": {
    label: "GL Accounts",
    icon: Folder,
    color: "text-amber-600",
    blocks: [
      {
        type: "topRevenueAccounts",
        label: "Top Revenue Accounts",
        icon: BarChart3,
        description: "Ranked list of revenue accounts",
      },
      {
        type: "topExpenseAccounts",
        label: "Top Expense Accounts",
        icon: Receipt,
        description: "Ranked list of expense accounts",
      },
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
      {
        type: "goalAchievement",
        label: "Goal Achievement",
        icon: Target,
        description: "Profitability metrics goal tracking chart",
      },
      {
        type: "kpiScorecard",
        label: "KPI Scorecard",
        icon: ClipboardList,
        description: "Performance metrics scorecard table",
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

  return (
    <div className="w-full bg-card dark:bg-card h-full flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border dark:border-border bg-muted dark:bg-muted">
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
            className="pl-10 pr-4 h-8 text-sm border-border bg-background dark:bg-background focus:border-blue-500 focus:ring-blue-500"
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
                const isDirectBlock = category.isDirectBlock;

                // For direct blocks (like Revenue Chart on new-report page), render without category wrapper
                if (isDirectBlock) {
                  return (
                    <div key={categoryKey} className="space-y-1">
                      {category.blocks.map((block: any) => {
                        const BlockIcon = block.icon;
                        return (
                          <button
                            key={block.type}
                            onClick={() => {
                              onClose();
                              onAddBlock(block.type, block.metricType);
                            }}
                            className="w-full flex items-center justify-start p-3 hover:bg-muted dark:hover:bg-muted rounded-lg border border-border dark:border-border bg-card dark:bg-card text-left transition-colors"
                          >
                            <BlockIcon className="h-4 w-4 mr-3 text-muted-foreground" />
                            <div className="flex-1 min-w-0">
                              <div className="text-base font-semibold text-foreground">
                                {block.label}
                              </div>
                              <div className="text-sm text-muted-foreground truncate leading-snug">
                                {block.description}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                }

                // Regular category rendering
                return (
                  <div
                    key={categoryKey}
                    className="border border-border dark:border-border rounded-lg overflow-hidden bg-card dark:bg-card"
                  >
                    <button
                      onClick={() => toggleCategory(categoryKey)}
                      className="w-full p-3 flex items-center justify-between hover:bg-muted dark:hover:bg-muted text-left"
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
                                        onClose();
                                        // Pass metricType if it exists on the block
                                        onAddBlock(
                                          block.type,
                                          block.metricType
                                        );
                                      }
                                    }}
                                    className="flex-1 flex items-center justify-start p-2 hover:bg-background dark:hover:bg-background rounded text-left"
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
                                            className="w-full flex items-center justify-between p-2 hover:bg-background dark:hover:bg-background rounded text-left group"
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
      <div className="p-3 border-t border-border dark:border-border bg-card dark:bg-card">
        <div className="text-xs text-muted-foreground dark:text-muted-foreground text-center">
          Click components to add them to your report
        </div>
      </div>
    </div>
  );
}
