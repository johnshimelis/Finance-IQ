"use client";

import React, { useState, useEffect, useRef } from "react";

interface BlockOption {
  type: string;
  label: string;
  description: string;
  icon: string;
  category: string;
  defaultWidth: number;
  defaultHeight: number;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (blockType: string) => void;
  blockOptions: BlockOption[];
  position?: { x: number; y: number };
}

const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelect,
  blockOptions,
  position,
}) => {
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [filteredOptions, setFilteredOptions] = useState<BlockOption[]>([]);
  const [adjustedPosition, setAdjustedPosition] = useState<{
    x: number;
    y: number;
  }>({ x: 0, y: 0 });
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filter options based on query
  useEffect(() => {
    if (!query.trim()) {
      setFilteredOptions(blockOptions);
    } else {
      const filtered = blockOptions.filter(
        (option) =>
          option.label.toLowerCase().includes(query.toLowerCase()) ||
          option.description.toLowerCase().includes(query.toLowerCase()) ||
          option.category.toLowerCase().includes(query.toLowerCase())
      );
      setFilteredOptions(filtered);
    }
    setSelectedIndex(0);
  }, [query, blockOptions]);

  // Calculate adjusted position to keep palette within viewport
  useEffect(() => {
    if (position && isOpen) {
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const paletteWidth = 500; // Approximate width
      const paletteHeight = 400; // Approximate height

      let x = position.x;
      let y = position.y;

      // Adjust horizontal position to keep palette within viewport
      if (x + paletteWidth / 2 > viewportWidth) {
        x = viewportWidth - paletteWidth / 2 - 20;
      } else if (x - paletteWidth / 2 < 0) {
        x = paletteWidth / 2 + 20;
      }

      // Position above cursor, but ensure it doesn't go off-screen
      y = y - 20; // Small offset above cursor
      if (y - paletteHeight < 0) {
        // If it would go off the top, position below cursor
        y = position.y + 20;
      }

      setAdjustedPosition({ x, y });
    }
  }, [position, isOpen]);

  // Focus input when palette opens
  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      setQuery("");
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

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
            onSelect(filteredOptions[selectedIndex].type);
          }
          break;
        case "Escape":
          e.preventDefault();
          onClose();
          break;
        case "/":
          // Prevent / from opening another palette while this one is open
          e.preventDefault();
          break;
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => document.removeEventListener("keydown", handleKeyDown);
    }
  }, [isOpen, filteredOptions, selectedIndex, onSelect, onClose]);

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={containerRef}
      className="fixed z-50 bg-card rounded-lg shadow-2xl border border-border overflow-hidden min-w-[400px] max-w-[600px] animate-in command-palette"
      style={{
        left: `${adjustedPosition.x}px`,
        top: `${adjustedPosition.y}px`,
        transform: "translate(-50%, -100%)",
      }}
    >
      {/* Header with search input */}
      <div className="flex items-center gap-3 p-3 border-b border-border bg-muted">
        <div className="h-4 w-4 text-muted-foreground text-sm font-mono">/</div>
        <div className="flex-1">
          <input
            ref={inputRef}
            type="text"
            placeholder="Type to search elements..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent border-none outline-none text-sm placeholder-muted-foreground text-foreground"
          />
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:bg-accent rounded-md transition-colors text-muted-foreground"
        >
          ✕
        </button>
      </div>

      {/* Results */}
      <div className="max-h-64 overflow-y-auto">
        {filteredOptions.length === 0 ? (
          <div className="p-4 text-center text-muted-foreground">
            <p className="text-sm">No elements found</p>
            <p className="text-xs">Try a different search term</p>
          </div>
        ) : (
          <div className="p-1">
            {filteredOptions.map((option, index) => (
              <button
                key={option.type}
                onClick={() => onSelect(option.type)}
                className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-all duration-150 hover:bg-accent ${
                  index === selectedIndex
                    ? "bg-accent border border-border"
                    : ""
                }`}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                {/* Icon */}
                <div className="flex-shrink-0 w-8 h-8 bg-muted rounded-md flex items-center justify-center text-muted-foreground text-sm">
                  📄
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-medium text-foreground text-sm truncate">
                      {option.label}
                    </h3>
                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-secondary text-secondary-foreground">
                      {option.category}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {option.description}
                  </p>
                  <div className="text-xs text-muted-foreground mt-1">
                    {option.defaultWidth}×{option.defaultHeight}
                  </div>
                </div>

                {/* Selection indicator */}
                {index === selectedIndex && (
                  <div className="flex-shrink-0 text-primary text-xs">↵</div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-2 border-t border-border bg-muted">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>Esc Close</span>
          </div>
          <span>{filteredOptions.length} elements</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
