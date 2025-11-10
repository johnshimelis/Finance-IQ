"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { MetricsBlock } from "../../types/blocks";
import { Grid3X3, LayoutGrid, Rows, Move, Eye, EyeOff } from "lucide-react";

interface MetricsSettingsDrawerProps {
  block: MetricsBlock;
  onUpdate: (block: MetricsBlock) => void;
  onClose: () => void;
}

export default function MetricsSettingsDrawer({
  block,
  onUpdate,
  onClose,
}: MetricsSettingsDrawerProps) {
  // Update layout
  const updateLayout = (layout: "grid" | "row" | "column" | "flexible") => {
    onUpdate({ ...block, layout });
  };

  // Update card size
  const updateCardSize = (cardSize: "small" | "medium" | "large") => {
    onUpdate({ ...block, cardSize });
  };

  // Toggle card visibility
  const toggleCardVisibility = (cardId: string) => {
    const updatedCards = block.availableCards.map((card) =>
      card.id === cardId ? { ...card, isVisible: !card.isVisible } : card
    );
    onUpdate({ ...block, availableCards: updatedCards });
  };

  return (
    <div className="space-y-6">
      {/* Layout Controls */}
      <div>
        <label className="text-sm font-medium text-foreground mb-3 block">
          Layout Mode
        </label>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={block.layout === "flexible" ? "default" : "outline"}
            onClick={() => updateLayout("flexible")}
            className="p-2"
            title="Flexible positioning"
          >
            <Move className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant={block.layout === "grid" ? "default" : "outline"}
            onClick={() => updateLayout("grid")}
            className="p-2"
            title="Fixed grid"
          >
            <Grid3X3 className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant={block.layout === "row" ? "default" : "outline"}
            onClick={() => updateLayout("row")}
            className="p-2"
            title="Single row"
          >
            <LayoutGrid className="w-4 h-4" />
          </Button>
          <Button
            size="sm"
            variant={block.layout === "column" ? "default" : "outline"}
            onClick={() => updateLayout("column")}
            className="p-2"
            title="Single column"
          >
            <Rows className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Card Size */}
      <div>
        <label className="text-sm font-medium text-foreground mb-3 block">
          Card Size
        </label>
        <div className="flex gap-2">
          {(["small", "medium", "large"] as const).map((size) => (
            <Button
              key={size}
              size="sm"
              variant={block.cardSize === size ? "default" : "outline"}
              onClick={() => updateCardSize(size)}
              className="px-4 text-sm capitalize"
            >
              {size}
            </Button>
          ))}
        </div>
      </div>

      {/* Card Visibility Controls */}
      <div>
        <label className="text-sm font-medium text-foreground mb-3 block">
          Card Visibility
        </label>
        <div className="flex flex-wrap gap-2">
          {block.availableCards.map((card) => (
            <Button
              key={card.id}
              size="sm"
              variant="outline"
              onClick={() => toggleCardVisibility(card.id)}
              className={`text-sm ${
                card.isVisible
                  ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
                  : "bg-muted"
              }`}
            >
              {card.isVisible ? (
                <Eye className="w-4 h-4 mr-1" />
              ) : (
                <EyeOff className="w-4 h-4 mr-1" />
              )}
              {card.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Card Arrangement */}
      {block.layout === "flexible" && (
        <div>
          <label className="text-sm font-medium text-foreground mb-3 block">
            Card Arrangement
          </label>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                // Arrange cards in a single row
                const visibleCards = block.availableCards.filter(
                  (card) => card.isVisible
                );
                const updatedCards = block.availableCards.map((card) => {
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
                });
                onUpdate({ ...block, availableCards: updatedCards });
              }}
              className="text-sm"
            >
              <LayoutGrid className="w-4 h-4 mr-2" />
              Single Row
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                // Arrange cards with one per row
                const visibleCards = block.availableCards.filter(
                  (card) => card.isVisible
                );
                const updatedCards = block.availableCards.map((card) => {
                  if (card.isVisible) {
                    const index = visibleCards.findIndex(
                      (c) => c.id === card.id
                    );
                    return { ...card, rowIndex: index, columnIndex: 0 };
                  }
                  return card;
                });
                onUpdate({ ...block, availableCards: updatedCards });
              }}
              className="text-sm"
            >
              <Rows className="w-4 h-4 mr-2" />
              One Card Per Row
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
