import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import EditableContent from "../EditableContent";
import { FinancialAnalysisItem } from "../../types/blocks";
import { Trash2, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FinancialAnalysisCardProps {
  item: FinancialAnalysisItem;
  onUpdate: (updatedItem: FinancialAnalysisItem) => void;
  onDelete: (id: string) => void;
  isDragging?: boolean;
  isSingleItem?: boolean;
}

export default function FinancialAnalysisCard({
  item,
  onUpdate,
  onDelete,
  isDragging = false,
  isSingleItem = false,
}: FinancialAnalysisCardProps) {
  const handleUpdateItem = (updates: Partial<FinancialAnalysisItem>) => {
    onUpdate({ ...item, ...updates });
  };

  // Determine if the card should be displayed as full width
  const isFullWidth = isSingleItem || item.columnIndex === 0;

  // Calculate a slight height difference for the second card when in vertical mode
  const isSecondCard = item.rowIndex === 1 && !isSingleItem;

  return (
    <Card
      className={`group h-full relative transition-all duration-150 
        ${
          isDragging
            ? "border-border opacity-50 shadow-lg scale-95"
            : "border-border hover:border-muted-foreground hover:shadow-sm"
        }
        ${
          isSingleItem
            ? "bg-card shadow-sm max-w-4xl mx-auto"
            : ""
        }
        ${isSecondCard ? "mt-2" : ""}
      `}
    >
      {/* Drag handle */}
      <div className="absolute top-2 left-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center">
        <div
          className="flex items-center justify-center h-8 w-8 rounded-full bg-secondary hover:bg-secondary cursor-grab active:cursor-grabbing"
          title="Drag to reorder"
        >
          <GripVertical className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>

      {/* Delete button */}
      <div className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 transition-opacity flex">
        <Button
          size="sm"
          variant="ghost"
          onClick={(e) => {
            e.stopPropagation();
            onDelete(item.id);
          }}
          onMouseDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20"
          title="Delete card"
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>

      {/* Card content with padding to accommodate the buttons */}
      <CardHeader className={`pb-2 ${isSingleItem ? "pt-12" : "pt-10"}`}>
        <CardTitle className="text-foreground">
          <EditableContent
            initialValue={item.title}
            onSave={(value) => handleUpdateItem({ title: value })}
            className="text-lg font-semibold"
            isTitle={true}
            richText={true}
          />
        </CardTitle>
        <div className="mt-1">
          <EditableContent
            initialValue={item.description}
            onSave={(value) => handleUpdateItem({ description: value })}
            className="text-sm text-muted-foreground"
            isTitle={true}
            richText={true}
          />
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <EditableContent
          initialValue={item.content}
          onSave={(value) => handleUpdateItem({ content: value })}
          multiline
          richText
          className="text-sm leading-relaxed"
        />
      </CardContent>
    </Card>
  );
}
