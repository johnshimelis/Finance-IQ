import React, { useState, useEffect, useRef } from "react";
import { BlockInsertOption } from "../../types/blocks";
import { Card, CardContent } from "@/components/ui/card";
import {
  Type,
  BarChart3,
  Table,
  LineChart,
  Calculator,
  FileText,
  TrendingUp,
  DollarSign,
  Target,
  FileBarChart,
  PieChart,
  Banknote,
  Activity,
  CreditCard,
  Briefcase,
  FileSignature,
  Columns,
  Palette,
  Image,
  Scissors,
  Package,
  Receipt,
  Folder,
} from "lucide-react";

const blockOptions: BlockInsertOption[] = [
  // Content Blocks
  {
    type: "text",
    label: "Text",
    description: "Add a paragraph or heading",
    icon: "Type",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 2,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 6,
  },
  {
    type: "executiveSummary",
    label: "Executive Summary",
    description: "Key highlights and performance overview",
    icon: "Briefcase",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 6,
  },

  // Financial Analysis Blocks
  {
    type: "individualMetric",
    label: "Metric Card",
    description: "Single financial metric in a clean card",
    icon: "Calculator",
    category: "financial",
    defaultWidth: 3,
    defaultHeight: 2,
    minWidth: 2,
    maxWidth: 6,
    minHeight: 2,
    maxHeight: 4,
  },
  {
    type: "groupedMetrics",
    label: "Metrics Group",
    description: "Multiple metrics in a simple grid",
    icon: "BarChart3",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 4,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },
  {
    type: "metrics",
    label: "Metrics Cards",
    description: "Display key financial metrics",
    icon: "Calculator",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },

  {
    type: "financialAnalysis",
    label: "Financial Analysis",
    description: "Revenue and expense analysis",
    icon: "TrendingUp",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "quarterlyTable",
    label: "Yearly Performance",
    description: "Yearly financial data table",
    icon: "Table",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 8,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "incomeStatement",
    label: "Income Statement",
    description: "Revenue and expense breakdown",
    icon: "FileBarChart",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 4,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "balanceSheet",
    label: "Balance Sheet",
    description: "Assets, liabilities and equity breakdown",
    icon: "FileBarChart",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "cashFlow",
    label: "Cash Flow Statement",
    description: "Operating, investing, and financing activities",
    icon: "CreditCard",
    category: "financial",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },
  {
    type: "revenueChart",
    label: "Revenue Chart",
    description: "Visual revenue growth trends",
    icon: "LineChart",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },
  {
    type: "cogsChart",
    label: "COGS Chart",
    description: "Cost of goods sold trends and analysis",
    icon: "Package",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },
  {
    type: "expensesChart",
    label: "Expenses Chart",
    description: "Operating expenses trends and analysis",
    icon: "Receipt",
    category: "analysis",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },
  {
    type: "topRevenueAccounts",
    label: "Top Revenue Accounts",
    description: "Ranked list of revenue accounts",
    icon: "BarChart3",
    category: "gl-accounts",
    defaultWidth: 6,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
    hasEditCapability: true,
  },
  {
    type: "topExpenseAccounts",
    label: "Top Expense Accounts",
    description: "Ranked list of expense accounts",
    icon: "Receipt",
    category: "gl-accounts",
    defaultWidth: 6,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
    hasEditCapability: true,
  },
  {
    type: "glAccountChart",
    label: "GL Account Chart",
    description:
      "Compare GL account groups from income statement, balance sheet, and chart of accounts",
    icon: "Folder",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "glAccountComparison",
    label: "GL Account Comparison",
    description:
      "Compare chart of accounts metrics between periods with horizontal bar charts",
    icon: "BarChart3",
    category: "gl-accounts",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "profitabilityGraph",
    label: "Profitability Graph",
    description: "Revenue vs costs breakeven analysis",
    icon: "TrendingUp",
    category: "analysis",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 8,
  },
  {
    type: "futureOutlook",
    label: "Future Outlook",
    description: "Projections and strategic outlook",
    icon: "Target",
    category: "analysis",
    defaultWidth: 12,
    defaultHeight: 3,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },

  // KPI Section
  {
    type: "kpiResults",
    label: "KPI Results",
    description: "Comprehensive KPI metrics with sparklines and trends",
    icon: "Target",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 3,
    maxWidth: 12,
    minHeight: 2,
    maxHeight: 10,
  },
  {
    type: "kpiProfitabilityChart",
    label: "KPI Profitability Chart",
    description: "Profitability metrics chart visualization only",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },
  {
    type: "kpiProfitabilityTable",
    label: "KPI Profitability Table",
    description: "Profitability KPI cards and data table only",
    icon: "Table",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "kpiLiquidityChart",
    label: "KPI Liquidity Chart",
    description: "Liquidity metrics chart visualization only",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },
  {
    type: "kpiLiquidityTable",
    label: "KPI Liquidity Table",
    description: "Liquidity KPI cards and data table only",
    icon: "Table",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "kpiEfficiencyChart",
    label: "KPI Efficiency Chart",
    description: "Efficiency metrics chart visualization only",
    icon: "BarChart3",
    category: "kpi",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 8,
  },
  {
    type: "kpiEfficiencyTable",
    label: "KPI Efficiency Table",
    description: "Efficiency KPI cards and data table only",
    icon: "Table",
    category: "kpi",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 10,
  },
  {
    type: "footer",
    label: "Report Footer",
    description: "Company information and copyright",
    icon: "FileSignature",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 2,
    minWidth: 8,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 3,
  },
  {
    type: "columnWrapper",
    label: "Columns Layout",
    description: "Side-by-side column layout (max 3)",
    icon: "Columns",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 6,
    minWidth: 8,
    maxWidth: 12,
    minHeight: 4,
    maxHeight: 12,
  },

  // Special Blocks
  {
    type: "pageBreak",
    label: "Page Break",
    description: "Force content below to start on a new page in PDF",
    icon: "Scissors",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 1,
    minWidth: 12,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 1,
  },
  {
    type: "banner",
    label: "Banner",
    description: "Colored background with editable text",
    icon: "Palette",
    category: "content",
    defaultWidth: 12,
    defaultHeight: 2,
    minWidth: 6,
    maxWidth: 12,
    minHeight: 1,
    maxHeight: 4,
  },

  {
    type: "media",
    label: "Media",
    description: "Images, videos, or galleries",
    icon: "Image",
    category: "content",
    defaultWidth: 6,
    defaultHeight: 4,
    minWidth: 3,
    maxWidth: 12,
    minHeight: 2,
    maxHeight: 8,
  },
  {
    type: "gridMedia",
    label: "Media Grid",
    description: "Multiple images in a grid layout",
    icon: "Image",
    category: "content",
    defaultWidth: 8,
    defaultHeight: 6,
    minWidth: 4,
    maxWidth: 12,
    minHeight: 3,
    maxHeight: 10,
  },
];

const iconComponents = {
  Type,
  Calculator,
  Table,
  LineChart,
  FileText,
  BarChart3,
  TrendingUp,
  DollarSign,
  Target,
  FileBarChart,
  PieChart,
  Banknote,
  Activity,
  CreditCard,
  Briefcase,
  Package,
  Receipt,
  FileSignature,
  Columns,
  Palette,
  Image,
  Scissors,
  Folder,
};

interface BlockSelectorProps {
  onSelectBlock: (blockType: string) => void;
  onClose: () => void;
  position: { top: number; left: number };
  query?: string;
}

export default function BlockSelector({
  onSelectBlock,
  onClose,
  position,
  query = "",
}: BlockSelectorProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selectorRef = useRef<HTMLDivElement>(null);

  const filteredOptions = blockOptions.filter(
    (option) =>
      option.label.toLowerCase().includes(query.toLowerCase()) ||
      option.description.toLowerCase().includes(query.toLowerCase())
  );

  // Group options by category
  const groupedOptions = React.useMemo(() => {
    const groups: Record<string, BlockInsertOption[]> = {};
    filteredOptions.forEach((option) => {
      const category = option.category || "content";
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(option);
    });
    return groups;
  }, [filteredOptions]);

  // Auto-position if going off screen
  const adjustedPosition = React.useMemo(() => {
    if (typeof window === "undefined") return position;

    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    const selectorWidth = 320; // w-80 = 320px
    const selectorHeight = 400; // increased for more options

    let { top, left } = position;

    // Adjust horizontal position if going off right edge
    if (left + selectorWidth > windowWidth) {
      left = windowWidth - selectorWidth - 20;
    }

    // Always ensure the selector is visible
    if (top + selectorHeight > windowHeight) {
      top = windowHeight - selectorHeight - 20;
    }

    // Ensure minimum distance from edges
    left = Math.max(10, left);
    top = Math.max(10, top);

    return { top, left };
  }, [position]);

  // Reset selected index when filtered options change
  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredOptions.length]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (filteredOptions.length === 0) return;

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev < filteredOptions.length - 1 ? prev + 1 : 0
          );
          break;
        case "ArrowUp":
          e.preventDefault();
          setSelectedIndex((prev) =>
            prev > 0 ? prev - 1 : filteredOptions.length - 1
          );
          break;
        case "Enter":
          e.preventDefault();
          if (filteredOptions[selectedIndex]) {
            onSelectBlock(filteredOptions[selectedIndex].type);
          }
          break;
        case "Escape":
          e.preventDefault();
          onClose();
          break;
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [selectedIndex, filteredOptions, onSelectBlock, onClose]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        selectorRef.current &&
        !selectorRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  // Scroll selected item into view
  useEffect(() => {
    if (selectorRef.current && filteredOptions.length > 0) {
      const selectedElement = selectorRef.current.querySelector(
        `[data-option-index="${selectedIndex}"]`
      );
      if (selectedElement) {
        selectedElement.scrollIntoView({
          block: "nearest",
          behavior: "smooth",
        });
      }
    }
  }, [selectedIndex, filteredOptions.length]);

  if (filteredOptions.length === 0) {
    return (
      <div
        ref={selectorRef}
        className="fixed z-[9999] w-80"
        style={{
          top: `${adjustedPosition.top}px`,
          left: `${adjustedPosition.left}px`,
        }}
      >
        <Card className="shadow-xl border border-border bg-white dark:bg-gray-800">
          <CardContent className="p-0">
            <div className="p-2 border-b bg-muted">
              <p className="text-xs text-muted-foreground">
                Press Esc to close
              </p>
            </div>
            <div className="p-6 text-center">
              <div className="text-muted-foreground mb-2">
                <FileText className="w-12 h-12 mx-auto" />
              </div>
              <p className="text-sm text-muted-foreground mb-1">
                No blocks found
              </p>
              <p className="text-xs text-muted-foreground">
                {query ? `No blocks match "${query}"` : "No blocks available"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const categoryLabels = {
    content: "Content",
    financial: "Financial Data",
    analysis: "Analysis & Charts",
    "gl-accounts": "GL Accounts",
    kpi: "KPI Analytics",
  };

  // Create a flat list with running index for proper keyboard navigation
  let currentRunningIndex = 0;

  return (
    <div
      ref={selectorRef}
      className="fixed z-[9999] w-80"
      style={{
        top: `${adjustedPosition.top}px`,
        left: `${adjustedPosition.left}px`,
      }}
    >
      <Card className="shadow-xl border border-border bg-white dark:bg-gray-800">
        <CardContent className="p-0">
          <div className="p-2 border-b bg-muted">
            <p className="text-xs text-muted-foreground">
              Press ↑↓ to navigate, Enter to select, Esc to close
            </p>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {Object.entries(groupedOptions).map(([category, options]) => (
              <div key={category}>
                <div className="px-3 py-2 text-xs font-semibold text-muted-foreground bg-gray-50 dark:bg-gray-800 border-b">
                  {categoryLabels[category as keyof typeof categoryLabels] ||
                    category}
                </div>
                {options.map((option) => {
                  const optionIndex = currentRunningIndex++;
                  const IconComponent =
                    iconComponents[option.icon as keyof typeof iconComponents];
                  const isSelected = optionIndex === selectedIndex;

                  return (
                    <div
                      key={option.type}
                      data-option-index={optionIndex}
                      className={`p-3 cursor-pointer transition-colors flex items-center gap-3 ${
                        isSelected
                          ? "bg-blue-50 dark:bg-blue-900/20 border-l-2 border-blue-500"
                          : "hover:bg-gray-50 dark:hover:bg-gray-700"
                      }`}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onSelectBlock(option.type);
                      }}
                      onMouseDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                      }}
                      onMouseEnter={() => setSelectedIndex(optionIndex)}
                    >
                      <div
                        className={`p-2 rounded-lg ${
                          isSelected ? "bg-blue-100" : "bg-secondary"
                        }`}
                      >
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div className="flex-1">
                        <div className="font-medium text-sm">
                          {option.label}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {option.description}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
