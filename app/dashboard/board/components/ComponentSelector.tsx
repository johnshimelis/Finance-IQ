import React, { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  BarChart3,
  LineChart,
  PieChart,
  TrendingUp,
  DollarSign,
  Target,
  FileText,
  Calendar,
  Activity,
  Gauge,
  Table,
  Calculator,
  AlertCircle,
  CheckCircle,
  Package,
  Receipt,
  Folder,
  CreditCard,
  Banknote,
  FileBarChart,
  FileSignature,
} from "lucide-react";
import { blockOptions } from "../../shared/blockOptions";

interface ComponentSelectorProps {
  selectedComponents: string[];
  onComponentsSelect: (components: string[]) => void;
}

// Icon mapping for block types
const iconMapping: { [key: string]: any } = {
  Calculator,
  BarChart3,
  FileBarChart,
  CreditCard,
  LineChart,
  Package,
  Receipt,
  TrendingUp,
  Folder,
  Table,
  DollarSign,
  Banknote,
  Activity,
  FileSignature,
};

// Group blockOptions by category
const getComponentCategories = () => {
  const categoryMap: { [key: string]: { name: string; description: string; components: any[] } } = {};

  blockOptions.forEach((block) => {
    const categoryId = block.category;

    if (!categoryMap[categoryId]) {
      // Map category IDs to display names
      const categoryNames: { [key: string]: string } = {
        financial: "Financial Statements",
        analytics: "Charts & Visualizations",
        "gl-accounts": "GL Accounts",
        kpi: "KPI Charts",
        "kpi-cards": "KPI Cards",
        content: "Content Blocks"
      };

      categoryMap[categoryId] = {
        name: categoryNames[categoryId] || categoryId,
        description: "",
        components: []
      };
    }

    categoryMap[categoryId].components.push({
      id: block.type,
      name: block.label,
      description: block.description,
      icon: iconMapping[block.icon] || BarChart3,
      popular: ["revenueChart", "totalRevenueCard", "incomeStatement"].includes(block.type)
    });
  });

  return Object.keys(categoryMap).map(id => ({
    id,
    ...categoryMap[id]
  }));
};

export default function ComponentSelector({
  selectedComponents,
  onComponentsSelect,
}: ComponentSelectorProps) {
  const componentCategories = getComponentCategories();

  const toggleComponent = (componentId: string) => {
    if (selectedComponents.includes(componentId)) {
      onComponentsSelect(selectedComponents.filter(id => id !== componentId));
    } else {
      onComponentsSelect([...selectedComponents, componentId]);
    }
  };

  return (
    <div className="space-y-6">
       <div className="overflow-y-auto max-h-[60vh] thin-scrollbar">
        {componentCategories.map((category) => (
            <div key={category.id} className="mb-6">
              <h4 className="text-sm font-semibold text-foreground mb-3 px-2 py-1 bg-secondary rounded">
                {category.name}
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {category.components.map((component) => {
                  const IconComponent = component.icon;
                  const isSelected = selectedComponents.includes(component.id);
                  return (
                    <button
                      key={component.id}
                      onClick={() => toggleComponent(component.id)}
                      className={`flex flex-col items-start p-4 border-2 rounded-lg transition-colors text-left ${
                        isSelected
                          ? "border-blue-300 bg-blue-50 dark:bg-blue-900/20"
                          : "border-border hover:border-blue-300 hover:bg-blue-50 dark:bg-blue-900/20"
                      }`}
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className={`p-2 rounded-lg bg-secondary`}
                        >
                          <IconComponent
                            className={`h-5 w-5 text-muted-foreground`}
                          />
                        </div>
                        <div
                          className={`text-sm font-medium text-foreground`}
                        >
                          {component.name}
                          {isSelected && (
                            <span className="ml-2 text-xs text-white bg-blue-500 px-2 py-1 rounded">
                              Selected
                            </span>
                          )}
                        </div>
                      </div>
                      <p
                        className={`text-xs leading-relaxed text-gray-600`}
                      >
                        {component.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}
