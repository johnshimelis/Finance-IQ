import React, { useState, useRef, useEffect } from "react";
import { MetricsBlock } from "../../types/blocks";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Trash2,
  GripVertical,
  Settings,
  Plus,
  Eye,
  EyeOff,
  Grid3X3,
  LayoutGrid,
  Rows,
  Move,
  DollarSign,
  Calculator,
  TrendingUp,
  Target,
} from "lucide-react";
import {
  type SelectedPeriod,
  type FinancialData,
  transformDataWithCache,
} from "../../utils/financialDataService";
import { useFinanceData } from "../../contexts/FinanceDataContext";
import EditableContent from "../EditableContent";
import { Permissions } from "../../types/permissions";
interface MetricsBlockComponentProps {
  permissions: Permissions | null;
  block: MetricsBlock;
  onUpdate: (block: MetricsBlock) => void;
  onDelete: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  reportData: any;
  onContentChange: (field: string, value: string) => void;
  financialData: any;
  isInColumn?: boolean;
  selectedPeriod: SelectedPeriod;
  loggedIn?: boolean;
}

// Sample data for fallback
const sampleFinancialData: FinancialData = {
  incomeStatement: [
    {
      id: "1",
      account: "Sales",
      account_name: "Sales Revenue",
      amount: 850000,
      type: "revenue",
      date: "2024-04-01",
    },
    {
      id: "2",
      account: "Services",
      account_name: "Service Revenue",
      amount: 550000,
      type: "revenue",
      date: "2024-04-01",
    },
    {
      id: "3",
      account: "COGS",
      account_name: "Cost of Goods Sold",
      amount: 480000,
      type: "cost_of_goods_sold",
      date: "2024-04-01",
    },
    {
      id: "4",
      account: "Salaries",
      account_name: "Salaries and Wages",
      amount: 285000,
      type: "expense",
      date: "2024-04-01",
    },
    {
      id: "5",
      account: "Rent",
      account_name: "Rent Expense",
      amount: 62000,
      type: "expense",
      date: "2024-04-01",
    },
    {
      id: "6",
      account: "Utilities",
      account_name: "Utilities Expense",
      amount: 35000,
      type: "expense",
      date: "2024-04-01",
    },
  ],
  balanceSheet: [
    {
      id: "1",
      account: "Cash",
      amount: 450000,
      type: "asset",
      date: "2024-04-30",
    },
    {
      id: "2",
      account: "Accounts Receivable",
      amount: 275000,
      type: "asset",
      date: "2024-04-30",
    },
    {
      id: "3",
      account: "Inventory",
      amount: 320000,
      type: "asset",
      date: "2024-04-30",
    },
    {
      id: "4",
      account: "Equipment",
      amount: 650000,
      type: "asset",
      date: "2024-04-30",
    },
    {
      id: "5",
      account: "Accounts Payable",
      amount: 165000,
      type: "liability",
      date: "2024-04-30",
    },
  ],
  cashFlow: [],
  period: { startDate: "2024-04-01", endDate: "2024-04-30", type: "monthly" },
};

// Classification rules
const classificationRules = [
  {
    name: "Income",
    abbreviation: "INC",
    netSuiteType: "Income",
    isDefault: true,
    normalBalance: "Credit",
  },
  {
    name: "Cost of Goods Sold",
    abbreviation: "COGS",
    netSuiteType: "COGS",
    isDefault: true,
    normalBalance: "Debit",
  },
  {
    name: "Operating Expenses",
    abbreviation: "OPEX",
    netSuiteType: "Expense",
    isDefault: true,
    normalBalance: "Debit",
  },
];

export default function MetricsBlockComponent({
  permissions,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart: blockDragStart,
  onDragOver: blockDragOver,
  onDrop: blockDrop,
  isDragging = false,
  reportData,
  onContentChange,
  financialData,
  isInColumn = false,
  selectedPeriod,
  loggedIn = true,
}: MetricsBlockComponentProps) {
  const [showSettings, setShowSettings] = useState(false);

  // Use refs for drag state management to avoid React rendering issues
  const draggedCardRef = useRef<string | null>(null);
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [dropZone, setDropZone] = useState<{
    rowIndex: number;
    columnIndex: number;
  } | null>(null);
  const isDraggingRef = useRef(false);
  const canEdit = permissions?.canEdit;

  // Use a ref to store the last dragged card ID as a backup for when dataTransfer fails
  const lastDraggedCardIdRef = useRef<string | null>(null);

  const { financialData: contextFinancialData } = useFinanceData();

  // Clear drag state when component unmounts
  useEffect(() => {
    return () => {
      draggedCardRef.current = null;
      isDraggingRef.current = false;
      lastDraggedCardIdRef.current = null;
    };
  }, []);

  // Initialize block with default structure if needed - moved to useMemo for consistency
  const currentBlock = React.useMemo((): MetricsBlock => {
    if (!block.availableCards || block.availableCards.length === 0) {
      return {
        ...block,
        title: block.title || "Financial Metrics",
        description: block.description || "Key performance indicators",
        layout: block.layout || "flexible",
        cardsPerRow: block.cardsPerRow || 4,
        cardSize: block.cardSize || "medium",
        availableCards: [
          {
            id: "revenue-card",
            type: "revenue",
            label: "Revenue",
            value: "$0",
            icon: "DollarSign",
            color: "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20",
            isVisible: true,
            rowIndex: 0,
            columnIndex: 0,
          },
          {
            id: "profit-margin-card",
            type: "profitMargin",
            label: "Profit Margin",
            value: "0%",
            icon: "Calculator",
            color: "text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/20",
            isVisible: true,
            rowIndex: 0,
            columnIndex: 1,
          },
          {
            id: "growth-card",
            type: "yoyGrowth",
            label: "YoY Growth",
            value: "0%",
            icon: "TrendingUp",
            color: "text-purple-600 bg-purple-50",
            isVisible: true,
            rowIndex: 0,
            columnIndex: 2,
          },
          {
            id: "roi-card",
            type: "roi",
            label: "ROI",
            value: "0%",
            icon: "Target",
            color: "text-orange-600 bg-orange-50",
            isVisible: true,
            rowIndex: 0,
            columnIndex: 3,
          },
        ],
      };
    }

    // Migrate old position-based cards to row/column system
    if (block.availableCards.some((card) => "position" in card)) {
      const migratedCards = block.availableCards.map((card, index) => ({
        ...card,
        rowIndex: Math.floor(index / 4),
        columnIndex: index % 4,
      }));
      return { ...block, availableCards: migratedCards, layout: "flexible" };
    }

    return block;
  }, [block]);

  // Get current period data with calculations
  const getCurrentPeriodData = React.useMemo(() => {
    if (!contextFinancialData || !selectedPeriod) return null;

    const monthNames = [
      "january",
      "february",
      "march",
      "april",
      "may",
      "june",
      "july",
      "august",
      "september",
      "october",
      "november",
      "december",
    ];

    let month: string;
    if (selectedPeriod.viewMode === "quarterly") {
      const quarterStartMonths = { 1: 0, 2: 3, 3: 6, 4: 9 };
      month = monthNames[quarterStartMonths[selectedPeriod.activeQuarter]];
    } else {
      month = monthNames[parseInt(selectedPeriod.month) - 1];
    }

    const currentPeriodKey = `${month}-${selectedPeriod.year}`;
    const currentPeriodData = contextFinancialData[currentPeriodKey];

    if (!currentPeriodData || currentPeriodData.length === 0) return null;

    return currentPeriodData
      .filter(
        (item) =>
          item.statement === "income" || item.statement === "Income Statement"
      )
      .map((item) => {
        const accountName = item.account_name || item.account || "Unknown";
        const accountType = item.account_type || "Expense";
        const balanceValue = item.balance || item.amount;

        let numericValue = 0;
        if (typeof balanceValue === "string") {
          numericValue = parseFloat(balanceValue.replace(/,/g, "")) || 0;
        } else if (typeof balanceValue === "number") {
          numericValue = balanceValue;
        }

        const ruleCandidates = classificationRules.filter(
          (r) => r.netSuiteType === accountType
        );
        let rule = ruleCandidates.find(
          (r) =>
            !r.isDefault &&
            (accountName || "").toLowerCase().includes(r.name.toLowerCase())
        );
        if (!rule) rule = ruleCandidates.find((r) => r.isDefault);
        if (!rule) return null;

        const signedValue =
          rule.normalBalance === "Credit" ? -numericValue : numericValue;

        return {
          id: item.id || item.account_id || Math.random().toString(),
          account: accountName,
          account_name: accountName,
          amount: signedValue,
          type: rule.name.toLowerCase().includes("income")
            ? "revenue"
            : rule.name.toLowerCase().includes("cost of goods")
            ? "cost_of_goods_sold"
            : "expense",
          date: item.date || new Date().toISOString().split("T")[0],
        };
      })
      .filter(Boolean);
  }, [contextFinancialData, selectedPeriod]);

  // Calculate metrics
  const calculatedMetrics = React.useMemo(() => {
    const dataToUse = getCurrentPeriodData
      ? {
          incomeStatement: getCurrentPeriodData as any[],
          balanceSheet: [],
          cashFlow: [],
          period: {
            startDate: selectedPeriod?.month + "/01/" + selectedPeriod?.year,
            endDate: selectedPeriod?.month + "/30/" + selectedPeriod?.year,
            type: selectedPeriod?.viewMode || "monthly",
          },
        }
      : financialData || sampleFinancialData;

    const cacheKey = `metrics-${dataToUse.period.startDate}-${dataToUse.period.type}`;

    return transformDataWithCache(cacheKey, [dataToUse], (data) => {
      const [financial] = data as FinancialData[];

      const totalRevenue = financial.incomeStatement
        .filter((item) => item.type === "revenue")
        .reduce((sum, item) => sum + Math.abs(item.amount), 0);

      const costOfGoodsSold = financial.incomeStatement
        .filter((item) => item.type === "cost_of_goods_sold")
        .reduce((sum, item) => sum + Math.abs(item.amount), 0);

      const grossProfit = totalRevenue - costOfGoodsSold;
      const grossProfitMarginPercent =
        totalRevenue > 0
          ? ((grossProfit / totalRevenue) * 100).toFixed(1)
          : "0.0";

      const operatingExpenses = financial.incomeStatement
        .filter((item) => item.type === "expense")
        .reduce((sum, item) => sum + Math.abs(item.amount), 0);

      const operatingIncome = grossProfit - operatingExpenses;
      const totalAssets = financial.balanceSheet
        .filter((item) => item.type === "asset")
        .reduce((sum, item) => sum + item.amount, 0);

      const roiPercent =
        totalAssets > 0
          ? ((operatingIncome / totalAssets) * 100).toFixed(1)
          : "0.0";

      let formattedRevenue = "$0";
      if (totalRevenue >= 1000000000) {
        formattedRevenue = `$${(totalRevenue / 1000000000).toFixed(1)}B`;
      } else if (totalRevenue >= 1000000) {
        formattedRevenue = `$${(totalRevenue / 1000000).toFixed(1)}M`;
      } else if (totalRevenue >= 100000) {
        formattedRevenue = `$${Math.round(totalRevenue / 1000)}K`;
      } else if (totalRevenue >= 1000) {
        formattedRevenue = `$${(totalRevenue / 1000).toFixed(1)}K`;
      } else if (totalRevenue > 0) {
        formattedRevenue = `$${totalRevenue.toFixed(0)}`;
      }

      return {
        revenue: formattedRevenue,
        profitMargin: `${grossProfitMarginPercent}%`,
        yoyGrowth: reportData.yoyGrowth || "15%",
        roi: `${roiPercent}%`,
      };
    });
  }, [getCurrentPeriodData, financialData, reportData, selectedPeriod]);

  // Update card values when metrics change - but not during drag operations
  React.useEffect(() => {
    // Don't update values while dragging to prevent interference
    if (draggedCardId || isDraggingRef.current) return;

    // Create a deep copy of cards to ensure proper comparison
    const updatedCards = JSON.parse(
      JSON.stringify(currentBlock.availableCards)
    ).map((card: any) => {
      switch (card.type) {
        case "revenue":
          return { ...card, value: calculatedMetrics.revenue };
        case "profitMargin":
          return { ...card, value: calculatedMetrics.profitMargin };
        case "yoyGrowth":
          return { ...card, value: calculatedMetrics.yoyGrowth };
        case "roi":
          return { ...card, value: calculatedMetrics.roi };
        default:
          return card;
      }
    });

    // Compare stringified versions to prevent unnecessary updates
    const currentCardsStr = JSON.stringify(currentBlock.availableCards);
    const updatedCardsStr = JSON.stringify(updatedCards);

    if (currentCardsStr !== updatedCardsStr) {
      // Only update if there's an actual change and we're not dragging
      onUpdate({ ...currentBlock, availableCards: updatedCards });
    }
  }, [calculatedMetrics, currentBlock, onUpdate, draggedCardId, isDraggingRef]);

  // Organize cards into rows and columns with max 4 per row
  const grid = React.useMemo(() => {
    const visibleCards = currentBlock.availableCards.filter(
      (card) => card.isVisible
    );
    const grid: ((typeof visibleCards)[0] | null)[][] = [];

    visibleCards.forEach((card) => {
      // Ensure the row exists
      if (!grid[card.rowIndex]) {
        grid[card.rowIndex] = [];
      }
      // Limit to max 4 cards per row
      if (card.columnIndex < 4) {
        grid[card.rowIndex][card.columnIndex] = card;
      }
    });

    return grid;
  }, [currentBlock.availableCards]);

  // Get icon component
  const getIconComponent = (iconName: string) => {
    const icons = {
      DollarSign,
      Calculator,
      TrendingUp,
      Target,
    };
    return icons[iconName as keyof typeof icons] || DollarSign;
  };

  // Handle card drag start
  const handleCardDragStart = React.useCallback(
    (e: React.DragEvent, cardId: string) => {
      e.stopPropagation();

      // Store card ID explicitly in dataTransfer
      e.dataTransfer.setData("text/plain", cardId);

      try {
        // Set other formats for maximum compatibility
        e.dataTransfer.setData("application/json", JSON.stringify({ cardId }));
      } catch (err) {
        // Some browsers might restrict multiple formats
        console.log("Couldn't set additional data formats:", err);
      }

      e.dataTransfer.effectAllowed = "move";

      // Set opacity on the dragged element for visual feedback
      const target = e.currentTarget as HTMLElement;
      if (target) {
        target.style.opacity = "0.5";
      }

      // Store in our backup ref
      lastDraggedCardIdRef.current = cardId;

      // Use both ref and state but with delay to avoid rendering issues
      isDraggingRef.current = true;
      draggedCardRef.current = cardId;

      // Delay state update to avoid React re-render during drag start
      requestAnimationFrame(() => {
        setDraggedCardId(cardId);
      });
    },
    []
  );

  // Handle drop zone hover
  const handleDropZoneEnter = React.useCallback(
    (e: React.DragEvent, rowIndex: number, columnIndex: number) => {
      e.preventDefault();
      e.stopPropagation();

      // Only process if we're actually dragging
      if (!isDraggingRef.current || !draggedCardRef.current) return;

      setDropZone({ rowIndex, columnIndex });
    },
    []
  );

  // Helper function to clear drag state consistently
  const clearDragState = React.useCallback(() => {
    // Reset all refs first
    isDraggingRef.current = false;
    draggedCardRef.current = null;
    lastDraggedCardIdRef.current = null;

    // Then update React state
    setDraggedCardId(null);
    setDropZone(null);
  }, []);

  // Handle card drop
  const handleCardDrop = React.useCallback(
    (e: React.DragEvent, targetRowIndex: number, targetColumnIndex: number) => {
      e.preventDefault();
      e.stopPropagation();

      // Only process if we have an active drag operation
      if (!isDraggingRef.current) return;

      // Try to get the card ID from dataTransfer in different formats
      let cardId = e.dataTransfer.getData("text/plain");

      if (!cardId) {
        try {
          // Try to get from JSON format
          const jsonData = e.dataTransfer.getData("application/json");
          if (jsonData) {
            const data = JSON.parse(jsonData);
            cardId = data.cardId;
          }
        } catch (err) {
          console.log("Error parsing JSON data:", err);
        }
      }

      // Fallback to our ref if dataTransfer failed
      if (!cardId && lastDraggedCardIdRef.current) {
        cardId = lastDraggedCardIdRef.current;
      }

      if (!cardId) return;

      // FIX: Properly find the dragged card by ID
      const draggedCard = currentBlock.availableCards.find(
        (card) => card.id === cardId
      );
      if (!draggedCard) return;

      // Limit to max 4 columns unless one-per-row layout is intended
      if (targetColumnIndex >= 4 && targetColumnIndex !== 0) return;

      // Check if dropping in the same position
      if (
        draggedCard.rowIndex === targetRowIndex &&
        draggedCard.columnIndex === targetColumnIndex
      ) {
        // Same position - reset drag state but don't update positions
        clearDragState();
        return;
      }

      // Check if there's already a card at the target position
      const existingCard = currentBlock.availableCards.find(
        (card) =>
          card.rowIndex === targetRowIndex &&
          card.columnIndex === targetColumnIndex &&
          card.isVisible
      );

      // Create a copy of cards array to ensure we don't mutate state directly
      const updatedCards = JSON.parse(
        JSON.stringify(currentBlock.availableCards)
      );

      // Create the final state update with new positions
      let finalUpdatedCards;

      if (existingCard) {
        // Swap positions
        finalUpdatedCards = updatedCards.map((card: any) => {
          if (card.id === cardId) {
            return {
              ...card,
              rowIndex: targetRowIndex,
              columnIndex: targetColumnIndex,
            };
          } else if (card.id === existingCard.id) {
            return {
              ...card,
              rowIndex: draggedCard.rowIndex,
              columnIndex: draggedCard.columnIndex,
            };
          }
          return card;
        });
      } else {
        // Move to empty position
        finalUpdatedCards = updatedCards.map((card: any) => {
          if (card.id === cardId) {
            return {
              ...card,
              rowIndex: targetRowIndex,
              columnIndex: targetColumnIndex,
            };
          }
          return card;
        });
      }

      // Immediately update the block with new positions BEFORE clearing drag state
      // This ensures the positions update before React re-renders
      onUpdate({
        ...currentBlock,
        availableCards: finalUpdatedCards,
      });

      // Only after updating the positions, clear the drag state
      // This avoids any race conditions with state updates
      requestAnimationFrame(() => {
        clearDragState();
      });
    },
    [currentBlock, onUpdate, clearDragState]
  );

  // Handle drag end - always reset state
  const handleDragEnd = React.useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      // Reset opacity of the dragged element
      const target = e.currentTarget as HTMLElement;
      if (target) {
        target.style.opacity = "1";
      }

      // Use our helper to clear all drag state
      clearDragState();
    },
    [clearDragState]
  );

  // Toggle card visibility
  const toggleCardVisibility = React.useCallback(
    (cardId: string) => {
      const updatedCards = currentBlock.availableCards.map((card) =>
        card.id === cardId ? { ...card, isVisible: !card.isVisible } : card
      );
      onUpdate({ ...currentBlock, availableCards: updatedCards });
    },
    [currentBlock, onUpdate]
  );

  // Update layout
  const updateLayout = React.useCallback(
    (layout: "grid" | "row" | "column" | "flexible") => {
      onUpdate({ ...currentBlock, layout });
    },
    [currentBlock, onUpdate]
  );

  // Update card size
  const updateCardSize = React.useCallback(
    (cardSize: "small" | "medium" | "large") => {
      onUpdate({ ...currentBlock, cardSize });
    },
    [currentBlock, onUpdate]
  );

  // Get card size classes
  const getCardSizeClasses = React.useCallback(() => {
    const sizeMap = {
      small: isInColumn ? "p-2" : "p-3",
      medium: isInColumn ? "p-3" : "p-4",
      large: isInColumn ? "p-4" : "p-6",
    };
    return sizeMap[currentBlock.cardSize];
  }, [currentBlock.cardSize, isInColumn]);

  // Get text size classes
  const getTextSizeClasses = React.useCallback(() => {
    const sizeMap = {
      small: {
        label: isInColumn ? "text-xs" : "text-sm",
        value: isInColumn ? "text-sm" : "text-lg",
        icon: isInColumn ? "w-3 h-3" : "w-4 h-4",
      },
      medium: {
        label: isInColumn ? "text-xs" : "text-sm",
        value: isInColumn ? "text-lg" : "text-2xl",
        icon: isInColumn ? "w-3 h-3" : "w-4 h-4",
      },
      large: {
        label: isInColumn ? "text-sm" : "text-base",
        value: isInColumn ? "text-xl" : "text-3xl",
        icon: isInColumn ? "w-4 h-4" : "w-5 h-5",
      },
    };
    return sizeMap[currentBlock.cardSize];
  }, [currentBlock.cardSize, isInColumn]);

  const textSizes = getTextSizeClasses();
  const maxColumns = Math.max(...grid.map((row) => row.length), 4);

  // Helper function to sort cards for display
  const sortCardsInRow = React.useCallback((cards: any[]) => {
    // Sort cards by columnIndex to ensure they display in order
    return [...cards].sort((a, b) => a.columnIndex - b.columnIndex);
  }, []);

  // Render drop zone that doesn't take up space
  const renderDropZone = React.useCallback(
    (rowIndex: number, columnIndex: number, isNewRow: boolean = false) => {
      const isActive =
        dropZone?.rowIndex === rowIndex &&
        dropZone?.columnIndex === columnIndex;
      const hasCard = grid[rowIndex]?.[columnIndex];

      if (hasCard && !isActive && !isNewRow) return null;

      // Don't render if not dragging
      if (!draggedCardId && !isDraggingRef.current) return null;

      // Limit to max 4 columns unless it's a new row
      if (!isNewRow && columnIndex >= 4) return null;

      // Generate a stable key with a unique suffix
      const zoneKey = `dropzone-${rowIndex}-${columnIndex}-${
        isNewRow ? "new" : "existing"
      }`;

      return (
        <div
          key={zoneKey}
          className={`
          border-2 border-dashed transition-all duration-200 rounded-lg
          ${
            isActive
              ? "border-blue-400 bg-blue-50 dark:bg-blue-900/20 scale-105"
              : "border-border bg-muted/50 hover:border-blue-300 hover:bg-blue-50 dark:bg-blue-900/20/50"
          }
          ${
            isNewRow
              ? "min-h-[120px] w-full"
              : "min-h-[120px] flex-1 min-w-[200px] max-w-[300px]"
          }
          flex items-center justify-center group cursor-pointer
        `}
          onDragOver={(e) => {
            e.preventDefault(); // Required for drop to work
            e.stopPropagation();
            handleDropZoneEnter(e, rowIndex, columnIndex);
          }}
          onDragEnter={(e) => {
            e.preventDefault(); // Required for consistent behavior
            e.stopPropagation();
            handleDropZoneEnter(e, rowIndex, columnIndex);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (
              dropZone?.rowIndex === rowIndex &&
              dropZone?.columnIndex === columnIndex
            ) {
              setDropZone(null);
            }
          }}
          onDrop={(e) => {
            e.preventDefault();
            e.stopPropagation();
            handleCardDrop(e, rowIndex, columnIndex);
          }}
        >
          <div className="flex flex-col items-center gap-2 text-muted-foreground group-hover:text-blue-500 transition-colors">
            <Plus className={isActive ? "w-8 h-8" : "w-6 h-6"} />
            <span className="text-xs font-medium">
              {isNewRow
                ? rowIndex === grid.length
                  ? "Drop here to create new row"
                  : "Drop here to create another row"
                : "Drop card here"}
            </span>
          </div>
        </div>
      );
    },
    [
      draggedCardId,
      dropZone,
      grid,
      handleCardDrop,
      handleDropZoneEnter,
      isDraggingRef,
    ]
  );

  // Render the flexible layout with proper drop zones even when there are gaps
  const renderFlexibleLayout = React.useCallback(() => {
    return (
      <div className="space-y-4">
        {grid.map((row, rowIndex) => {
          // Count actual cards in this row (non-null)
          const cardsInRow = row.filter(
            (card): card is NonNullable<typeof card> => card !== null
          );
          const cardsCount = cardsInRow.length;

          // Sort cards by column index for consistent display order
          const sortedCardsInRow = sortCardsInRow(cardsInRow);

          // Generate a stable row key
          const rowKey = `row-${rowIndex}-${sortedCardsInRow
            .map((c) => c.id)
            .join("-")}`;

          // Only show the row if we're dragging or if it has cards
          if (cardsCount === 0 && !draggedCardId && !isDraggingRef.current) {
            return null;
          }

          return (
            <div key={rowKey} className="w-full relative">
              {/* When not dragging, only render actual cards in a flexible container that fills the row */}
              {!draggedCardId && !isDraggingRef.current ? (
                <div className="flex gap-4 w-full">
                  {sortedCardsInRow.map((card) => {
                    const IconComponent = getIconComponent(card.icon);

                    // Generate a stable card key
                    const cardKey = `card-${card.id}-${card.rowIndex}-${card.columnIndex}`;

                    // Calculate width based on number of cards - all cards share the width evenly
                    const cardWidthClass =
                      cardsCount === 1
                        ? "w-full"
                        : cardsCount === 2
                        ? "w-1/2"
                        : cardsCount === 3
                        ? "w-1/3"
                        : "w-1/4";

                    return (
                      <Card
                        key={cardKey}
                        className={`
                          border border-border transition-all group/card
                          ${cardWidthClass} min-w-0 
                          cursor-grab hover:cursor-grab
                          hover:shadow-md hover:border-border
                        `}
                        draggable={true}
                        onDragStart={(e) => {
                          e.stopPropagation();
                          handleCardDragStart(e, card.id);
                        }}
                        onDragEnd={(e) => {
                          e.stopPropagation();
                          handleDragEnd(e);
                        }}
                        onDragOver={(e) => {
                          // Prevent default to allow drop
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          e.stopPropagation();

                          // Handle drop on another card (for reordering)
                          const draggedId =
                            e.dataTransfer.getData("text/plain") ||
                            lastDraggedCardIdRef.current;
                          if (!draggedId) return;

                          // Don't do anything if dropping on itself
                          if (draggedId === card.id) {
                            clearDragState();
                            return;
                          }

                          // Find the dragged card
                          const draggedCard = currentBlock.availableCards.find(
                            (c) => c.id === draggedId
                          );
                          if (!draggedCard) {
                            clearDragState();
                            return;
                          }

                          // Swap column indices to reorder within the row
                          if (draggedCard.rowIndex === card.rowIndex) {
                            // Only swap within the same row
                            const updatedCards =
                              currentBlock.availableCards.map((c) => {
                                if (c.id === draggedId) {
                                  return {
                                    ...c,
                                    columnIndex: card.columnIndex,
                                  };
                                } else if (c.id === card.id) {
                                  return {
                                    ...c,
                                    columnIndex: draggedCard.columnIndex,
                                  };
                                }
                                return c;
                              });

                            // Update the block with swapped positions
                            onUpdate({
                              ...currentBlock,
                              availableCards: updatedCards,
                            });
                          } else {
                            // Move card to this row
                            const updatedCards =
                              currentBlock.availableCards.map((c) => {
                                if (c.id === draggedId) {
                                  return {
                                    ...c,
                                    rowIndex: card.rowIndex,
                                    columnIndex: card.columnIndex,
                                  };
                                } else if (c.id === card.id) {
                                  return {
                                    ...c,
                                    columnIndex: draggedCard.columnIndex,
                                  };
                                }
                                return c;
                              });

                            // Update the block with new positions
                            onUpdate({
                              ...currentBlock,
                              availableCards: updatedCards,
                            });
                          }

                          // Clear drag state
                          clearDragState();
                        }}
                      >
                        <CardContent className={getCardSizeClasses()}>
                          <div className="flex items-center justify-between mb-2">
                            <div
                              className={`p-2 rounded-lg ${card.color} transition-colors`}
                            >
                              <IconComponent className={textSizes.icon} />
                            </div>
                            {loggedIn && canEdit && (
                              <div
                                className="opacity-0 group-hover/card:opacity-100 transition-opacity cursor-grab active:cursor-grabbing p-1 rounded hover:bg-secondary"
                                onMouseDown={(e) => {
                                  // Prevent interference with parent events
                                  e.stopPropagation();
                                }}
                                draggable={true}
                                onDragStart={(e) => {
                                  // Make the grip icon trigger the same drag operation as the card
                                  e.stopPropagation();
                                  handleCardDragStart(e, card.id);
                                }}
                                onDragEnd={(e) => {
                                  e.stopPropagation();
                                  handleDragEnd(e);
                                }}
                                title="Drag to reposition"
                              >
                                <GripVertical className="w-4 h-4 text-muted-foreground hover:text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="space-y-1">
                            <EditableContent
                              loggedIn={loggedIn}
                              canEdit={canEdit}
                              initialValue={card.label}
                              onSave={(value) => {
                                if (draggedCardId || isDraggingRef.current)
                                  return; // Don't update during drag
                                const updatedCards =
                                  currentBlock.availableCards.map((c) =>
                                    c.id === card.id
                                      ? { ...c, label: value }
                                      : c
                                  );
                                onUpdate({
                                  ...currentBlock,
                                  availableCards: updatedCards,
                                });
                              }}
                              className={`${textSizes.label} font-medium text-muted-foreground`}
                              richText={false}
                            />
                            <EditableContent
                              canEdit={canEdit}
                              loggedIn={loggedIn}
                              initialValue={card.value}
                              onSave={(value) => {
                                if (draggedCardId || isDraggingRef.current)
                                  return; // Don't update during drag
                                const updatedCards =
                                  currentBlock.availableCards.map((c) =>
                                    c.id === card.id ? { ...c, value } : c
                                  );
                                onUpdate({
                                  ...currentBlock,
                                  availableCards: updatedCards,
                                });
                              }}
                              className={`${textSizes.value} font-bold text-foreground`}
                              richText={false}
                            />
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                // When dragging, show all positions with drop zones for empty spots
                <div className="flex gap-4 w-full">
                  {Array.from({ length: 4 }).map((_, columnIndex) => {
                    const card = row[columnIndex];

                    // If there's a card in this position, render it
                    if (card) {
                      const IconComponent = getIconComponent(card.icon);
                      const isDraggedCard = draggedCardId === card.id;

                      // Generate a stable card key
                      const cardKey = `card-${card.id}-${card.rowIndex}-${card.columnIndex}`;

                      return (
                        <Card
                          key={cardKey}
                          className={`
                            border border-border transition-all group/card
                            flex-1 min-w-0 
                            ${
                              isDraggedCard
                                ? "opacity-50 scale-95 cursor-grabbing"
                                : "cursor-grab hover:cursor-grab"
                            }
                            hover:shadow-md hover:border-border
                            ${
                              currentBlock.cardSize === "small"
                                ? "max-w-[250px]"
                                : currentBlock.cardSize === "medium"
                                ? "max-w-[300px]"
                                : "max-w-[350px]"
                            }
                          `}
                          draggable={true}
                          onDragStart={(e) => {
                            e.stopPropagation();
                            handleCardDragStart(e, card.id);
                          }}
                          onDragEnd={(e) => {
                            e.stopPropagation();
                            handleDragEnd(e);
                          }}
                          onDragOver={(e) => {
                            // Prevent default to allow drop
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();

                            // Handle the exact same drop logic for drag mode
                            const draggedId =
                              e.dataTransfer.getData("text/plain") ||
                              lastDraggedCardIdRef.current;
                            if (!draggedId || draggedId === card.id) {
                              clearDragState();
                              return;
                            }

                            // Find the dragged card
                            const draggedCard =
                              currentBlock.availableCards.find(
                                (c) => c.id === draggedId
                              );
                            if (!draggedCard) {
                              clearDragState();
                              return;
                            }

                            // Swap positions
                            const updatedCards =
                              currentBlock.availableCards.map((c) => {
                                if (c.id === draggedId) {
                                  return {
                                    ...c,
                                    rowIndex: card.rowIndex,
                                    columnIndex: card.columnIndex,
                                  };
                                } else if (c.id === card.id) {
                                  return {
                                    ...c,
                                    rowIndex: draggedCard.rowIndex,
                                    columnIndex: draggedCard.columnIndex,
                                  };
                                }
                                return c;
                              });

                            // Update the block
                            onUpdate({
                              ...currentBlock,
                              availableCards: updatedCards,
                            });

                            // Clear drag state
                            clearDragState();
                          }}
                        >
                          <CardContent className={getCardSizeClasses()}>
                            <div className="flex items-center justify-between mb-2">
                              <div
                                className={`p-2 rounded-lg ${card.color} transition-colors`}
                              >
                                <IconComponent className={textSizes.icon} />
                              </div>
                              {loggedIn && canEdit && (
                                <div
                                  className="opacity-0 group-hover/card:opacity-100 transition-opacity cursor-grab active:cursor-grabbing p-1 rounded hover:bg-secondary"
                                  onMouseDown={(e) => {
                                    // Prevent interference with parent events
                                    e.stopPropagation();
                                  }}
                                  draggable={true}
                                  onDragStart={(e) => {
                                    // Make the grip icon trigger the same drag operation as the card
                                    e.stopPropagation();
                                    handleCardDragStart(e, card.id);
                                  }}
                                  onDragEnd={(e) => {
                                    e.stopPropagation();
                                    handleDragEnd(e);
                                  }}
                                  title="Drag to reposition"
                                >
                                  <GripVertical className="w-4 h-4 text-muted-foreground hover:text-muted-foreground" />
                                </div>
                              )}
                            </div>
                            <div className="space-y-1">
                              <EditableContent
                                canEdit={canEdit}
                                loggedIn={loggedIn}
                                initialValue={card.label}
                                onSave={(value) => {
                                  if (draggedCardId || isDraggingRef.current)
                                    return; // Don't update during drag
                                  const updatedCards =
                                    currentBlock.availableCards.map((c) =>
                                      c.id === card.id
                                        ? { ...c, label: value }
                                        : c
                                    );
                                  onUpdate({
                                    ...currentBlock,
                                    availableCards: updatedCards,
                                  });
                                }}
                                className={`${textSizes.label} font-medium text-muted-foreground`}
                                richText={false}
                              />
                              <EditableContent
                                canEdit={canEdit}
                                loggedIn={loggedIn}
                                initialValue={card.value}
                                onSave={(value) => {
                                  if (draggedCardId || isDraggingRef.current)
                                    return; // Don't update during drag
                                  const updatedCards =
                                    currentBlock.availableCards.map((c) =>
                                      c.id === card.id ? { ...c, value } : c
                                    );
                                  onUpdate({
                                    ...currentBlock,
                                    availableCards: updatedCards,
                                  });
                                }}
                                className={`${textSizes.value} font-bold text-foreground`}
                                richText={false}
                              />
                            </div>
                          </CardContent>
                        </Card>
                      );
                    } else {
                      // Empty position - render drop zone when dragging
                      return (
                        <div
                          key={`empty-${rowIndex}-${columnIndex}`}
                          className="flex-1 min-w-[200px] max-w-[300px]"
                        >
                          {renderDropZone(rowIndex, columnIndex)}
                        </div>
                      );
                    }
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Add new row drop zone when dragging */}
        {(draggedCardId || isDraggingRef.current) && (
          <div
            key={`new-row-${grid.length}`}
            className="w-full pt-2 border-t border-gray-100"
          >
            {renderDropZone(grid.length, 0, true)}
          </div>
        )}
      </div>
    );
  }, [
    grid,
    draggedCardId,
    isDraggingRef,
    getCardSizeClasses,
    textSizes,
    handleCardDragStart,
    handleDragEnd,
    currentBlock,
    onUpdate,
    renderDropZone,
    sortCardsInRow,
    clearDragState,
    lastDraggedCardIdRef,
  ]);

  return (
    <div
      className={`group relative p-4 rounded-lg border-2 transition-all ${
        isSelected
          ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
          : "border-transparent hover:border-border hover:bg-muted"
      } ${isDragging ? "opacity-50 transform scale-95" : ""}`}
      onClick={onSelect}
      draggable
      onDragStart={(e) => {
        // Make sure we have blockDragStart before calling it
        if (blockDragStart) blockDragStart(e);
      }}
      onDragOver={(e) => {
        // Prevent default to allow drop and call parent handler if exists
        e.preventDefault();
        if (blockDragOver) blockDragOver(e);
      }}
      onDrop={(e) => {
        e.preventDefault();
        // Only call parent drop handler if we're not handling card drops internally
        if (!isDraggingRef.current && blockDrop) {
          blockDrop(e);
        }
      }}
    >
      <div className="flex items-start gap-3">
        {loggedIn && canEdit && (
          <div
            className="flex-shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <GripVertical className="w-4 h-4 text-muted-foreground" />
          </div>
        )}

        <div className="flex-1">
          {/* Header with title and controls */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex-1">
              <EditableContent
                canEdit={canEdit}
                loggedIn={loggedIn}
                initialValue={currentBlock.title || "Financial Metrics"}
                onSave={(value) => onUpdate({ ...currentBlock, title: value })}
                className={
                  isInColumn
                    ? "text-lg font-semibold text-foreground"
                    : "text-xl font-semibold text-foreground"
                }
                isTitle={true}
                richText={false}
              />
              {currentBlock.description && (
                <EditableContent
                  canEdit={canEdit}
                  loggedIn={loggedIn}
                  initialValue={currentBlock.description}
                  onSave={(value) =>
                    onUpdate({ ...currentBlock, description: value })
                  }
                  className="text-sm text-muted-foreground mt-1"
                  richText={false}
                />
              )}
            </div>

            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                setShowSettings(!showSettings);
              }}
              className="opacity-0 group-hover:opacity-100 transition-opacity"
            >
              <Settings className="w-4 h-4" />
            </Button>
          </div>

          {/* Settings Panel */}
          {showSettings && loggedIn && canEdit && (
            <div className="mb-4 p-3 bg-muted rounded-lg border">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Layout Controls */}
                <div>
                  <label className="text-xs font-medium text-foreground mb-2 block">
                    Layout Mode
                  </label>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant={
                        currentBlock.layout === "flexible"
                          ? "default"
                          : "outline"
                      }
                      onClick={() => updateLayout("flexible")}
                      className="p-2"
                      title="Flexible positioning"
                    >
                      <Move className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant={
                        currentBlock.layout === "grid" ? "default" : "outline"
                      }
                      onClick={() => updateLayout("grid")}
                      className="p-2"
                      title="Fixed grid"
                    >
                      <Grid3X3 className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant={
                        currentBlock.layout === "row" ? "default" : "outline"
                      }
                      onClick={() => updateLayout("row")}
                      className="p-2"
                      title="Single row"
                    >
                      <LayoutGrid className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant={
                        currentBlock.layout === "column" ? "default" : "outline"
                      }
                      onClick={() => updateLayout("column")}
                      className="p-2"
                      title="Single column"
                    >
                      <Rows className="w-3 h-3" />
                    </Button>
                  </div>
                </div>

                {/* Card Size */}
                <div>
                  <label className="text-xs font-medium text-foreground mb-2 block">
                    Card Size
                  </label>
                  <div className="flex gap-1">
                    {["small", "medium", "large"].map((size) => (
                      <Button
                        key={size}
                        size="sm"
                        variant={
                          currentBlock.cardSize === size ? "default" : "outline"
                        }
                        onClick={() =>
                          updateCardSize(size as "small" | "medium" | "large")
                        }
                        className="p-2 text-xs capitalize"
                      >
                        {size}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Visibility Controls */}
              <div className="mt-4">
                <label className="text-xs font-medium text-foreground mb-2 block">
                  Card Visibility
                </label>
                <div className="flex flex-wrap gap-2">
                  {currentBlock.availableCards.map((card) => (
                    <Button
                      key={card.id}
                      size="sm"
                      variant="outline"
                      onClick={() => toggleCardVisibility(card.id)}
                      className={`text-xs ${
                        card.isVisible
                          ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
                          : "bg-muted"
                      }`}
                    >
                      {card.isVisible ? (
                        <Eye className="w-3 h-3 mr-1" />
                      ) : (
                        <EyeOff className="w-3 h-3 mr-1" />
                      )}
                      {card.label}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Card Arrangement */}
              {currentBlock.layout === "flexible" && (
                <div className="mt-4">
                  <label className="text-xs font-medium text-foreground mb-2 block">
                    Card Arrangement
                  </label>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        // Arrange cards in a single row
                        const visibleCards = currentBlock.availableCards.filter(
                          (card) => card.isVisible
                        );
                        const updatedCards = currentBlock.availableCards.map(
                          (card, i) => {
                            if (card.isVisible) {
                              return {
                                ...card,
                                rowIndex: 0,
                                columnIndex: visibleCards.findIndex(
                                  (c) => c.id === card.id
                                ),
                              };
                            }
                            return card;
                          }
                        );
                        onUpdate({
                          ...currentBlock,
                          availableCards: updatedCards,
                        });
                      }}
                      className="text-xs"
                    >
                      <LayoutGrid className="w-3 h-3 mr-1" />
                      Single Row
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        // Arrange cards with one per row
                        const visibleCards = currentBlock.availableCards.filter(
                          (card) => card.isVisible
                        );
                        const updatedCards = currentBlock.availableCards.map(
                          (card) => {
                            if (card.isVisible) {
                              const index = visibleCards.findIndex(
                                (c) => c.id === card.id
                              );
                              return {
                                ...card,
                                rowIndex: index,
                                columnIndex: 0,
                              };
                            }
                            return card;
                          }
                        );
                        onUpdate({
                          ...currentBlock,
                          availableCards: updatedCards,
                        });
                      }}
                      className="text-xs"
                    >
                      <Rows className="w-3 h-3 mr-1" />
                      One Card Per Row
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Flexible Grid Layout */}
          {currentBlock.layout === "flexible" && renderFlexibleLayout()}

          {/* Other layout modes - simplified versions */}
          {currentBlock.layout !== "flexible" && (
            <div
              className={
                currentBlock.layout === "row"
                  ? "flex flex-wrap gap-4"
                  : currentBlock.layout === "column"
                  ? "flex flex-col gap-4"
                  : isInColumn
                  ? "grid grid-cols-1 gap-3"
                  : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4"
              }
            >
              {currentBlock.availableCards
                .filter((card) => card.isVisible)
                .sort(
                  (a, b) =>
                    a.rowIndex * 10 +
                    a.columnIndex -
                    (b.rowIndex * 10 + b.columnIndex)
                )
                .map((card) => {
                  const IconComponent = getIconComponent(card.icon);

                  return (
                    <Card
                      key={card.id}
                      className="border border-border hover:shadow-md transition-shadow bg-white dark:bg-gray-800"
                    >
                      <CardContent className={getCardSizeClasses()}>
                        <div className="flex items-center justify-between mb-2">
                          <div className={`p-2 rounded-lg ${card.color}`}>
                            <IconComponent className={textSizes.icon} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <EditableContent
                            canEdit={canEdit}
                            loggedIn={loggedIn}
                            initialValue={card.label}
                            onSave={(value) => {
                              const updatedCards =
                                currentBlock.availableCards.map((c) =>
                                  c.id === card.id ? { ...c, label: value } : c
                                );
                              onUpdate({
                                ...currentBlock,
                                availableCards: updatedCards,
                              });
                            }}
                            className={`${textSizes.label} font-medium text-muted-foreground`}
                            richText={false}
                          />
                          <EditableContent
                            canEdit={canEdit}
                            loggedIn={loggedIn}
                            initialValue={card.value}
                            onSave={(value) => {
                              const updatedCards =
                                currentBlock.availableCards.map((c) =>
                                  c.id === card.id ? { ...c, value } : c
                                );
                              onUpdate({
                                ...currentBlock,
                                availableCards: updatedCards,
                              });
                            }}
                            className={`${textSizes.value} font-bold text-foreground`}
                            richText={false}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          )}

          {/* Data Source Info */}
          <div className="mt-4 text-xs text-muted-foreground text-center">
            {getCurrentPeriodData
              ? `Metrics calculated from data for ${selectedPeriod.month}/${selectedPeriod.year}`
              : "Sample metrics shown. Connect your financial data for accurate metrics."}
          </div>
        </div>

        <div className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          {loggedIn && canEdit && (
            <Button
              size="sm"
              variant="ghost"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(block.id);
              }}
              className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:bg-red-900/20"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
