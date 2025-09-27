import React, { useState, useRef, useEffect } from "react";
import { TextBlock } from "../../types/blocks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Type,
  Heading1,
  Heading2,
  Heading3,
  Trash2,
  GripVertical,
} from "lucide-react";
import { Permissions } from "../../types/permissions";

interface TextBlockComponentProps {
  permissions: Permissions | null;
  block: TextBlock;
  onUpdate: (block: TextBlock) => void;
  onDelete: (blockId: string) => void;
  isSelected?: boolean;
  onSelect?: () => void;
  onDragStart?: (e: React.DragEvent) => void;
  onDragOver?: (e: React.DragEvent) => void;
  onDragEnter?: (e: React.DragEvent) => void;
  onDragLeave?: (e: React.DragEvent) => void;
  onDrop?: (e: React.DragEvent) => void;
  isDragging?: boolean;
  isDropTarget?: boolean;
  isInColumn?: boolean;
  loggedIn?: boolean;
}

export default function TextBlockComponent({
  permissions,
  loggedIn = true,
  block,
  onUpdate,
  onDelete,
  isSelected = false,
  onSelect,
  onDragStart,
  onDragOver,
  onDragEnter,
  onDragLeave,
  onDrop,
  isDragging = false,
  isDropTarget = false,
  isInColumn = false,
}: TextBlockComponentProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(block.content);
  const [style, setStyle] = useState(block.style || "paragraph");
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);
  const canEdit = permissions?.canEdit;
  const canView = permissions?.canView;

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      // Set cursor to end
      const element = inputRef.current;
      element.setSelectionRange(element.value.length, element.value.length);
    }
  }, [isEditing]);

  const handleSave = () => {
    onUpdate({
      ...block,
      content,
      style,
    });
    setIsEditing(false);
  };

  const handleCancel = () => {
    setContent(block.content);
    setStyle(block.style || "paragraph");
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && e.metaKey) {
      handleSave();
    } else if (e.key === "Escape") {
      handleCancel();
    }
  };

  const renderContent = () => {
    if (isEditing) {
      return (
        <div className="space-y-3">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={style === "paragraph" ? "default" : "outline"}
              onClick={() => setStyle("paragraph")}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
            >
              <Type className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant={style === "heading1" ? "default" : "outline"}
              onClick={() => setStyle("heading1")}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
            >
              <Heading1 className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant={style === "heading2" ? "default" : "outline"}
              onClick={() => setStyle("heading2")}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
            >
              <Heading2 className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant={style === "heading3" ? "default" : "outline"}
              onClick={() => setStyle("heading3")}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
            >
              <Heading3 className="w-4 h-4" />
            </Button>
          </div>

          {style === "paragraph" ? (
            <Textarea
              ref={inputRef as React.RefObject<HTMLTextAreaElement>}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              className="min-h-[100px] resize-none"
              placeholder="Enter your text..."
            />
          ) : (
            <Input
              ref={inputRef as React.RefObject<HTMLInputElement>}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Enter your heading..."
            />
          )}

          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={handleSave}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
            >
              Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={handleCancel}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      );
    }

    const getTextStyle = () => {
      const baseStyles = isInColumn
        ? {
            heading1: "text-lg sm:text-xl font-bold text-foreground dark:text-foreground",
            heading2: "text-base sm:text-lg font-bold text-foreground dark:text-foreground",
            heading3: "text-sm sm:text-base font-semibold text-foreground dark:text-foreground",
            paragraph: "text-xs sm:text-sm text-muted-foreground dark:text-muted-foreground whitespace-pre-wrap",
          }
        : {
            heading1: "text-xl sm:text-2xl md:text-3xl font-bold text-foreground dark:text-foreground",
            heading2: "text-lg sm:text-xl md:text-2xl font-bold text-foreground dark:text-foreground",
            heading3: "text-base sm:text-lg md:text-xl font-semibold text-foreground dark:text-foreground",
            paragraph: "text-sm sm:text-base text-muted-foreground dark:text-muted-foreground whitespace-pre-wrap",
          };

      return baseStyles[style] || baseStyles.paragraph;
    };

    return (
      <div
        className={`cursor-pointer ${getTextStyle()} ${
          content ? "" : "text-muted-foreground dark:text-muted-foreground italic"
        }`}
        onClick={() => setIsEditing(true)}
      >
        {content || "Click to add text..."}
      </div>
    );
  };

  return (
    <div>
      {loggedIn && canEdit && (
        <div
          data-block-id={block.id} // Required for PDF generation
          className={`group relative p-4 rounded-lg border-2 transition-all ${
            isSelected
              ? "border-blue-500 dark:border-blue-400 bg-blue-50 dark:bg-blue-900/20"
              : isDropTarget
              ? "border-green-400 dark:border-green-300 bg-green-50 dark:bg-green-900/20 border-dashed"
              : "border-transparent hover:border-border dark:hover:border-border"
          } ${isDragging ? "opacity-50 transform scale-95" : ""}`}
          onClick={onSelect}
          draggable
          onDragStart={onDragStart}
          onDragOver={onDragOver}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
        >
          <div className="flex items-start gap-3">
            <div className="flex-1">{renderContent()}</div>
          </div>
        </div>
      )}
    </div>
  );
}
