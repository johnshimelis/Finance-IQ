import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CreditCard,
  Layers,
  Briefcase,
  MapPin,
  Building,
} from "lucide-react";

interface DashboardTypeSelectorProps {
  selectedType?: 'accounts' | 'classes' | 'departments' | 'locations' | 'subsidiaries';
  onTypeSelect: (type: 'accounts' | 'classes' | 'departments' | 'locations' | 'subsidiaries') => void;
}

const dashboardTypes = [
  {
    id: 'accounts' as const,
    name: 'Account Dashboard',
    description: 'Create dashboards focused on specific accounts with financial metrics, transaction analysis, and account health indicators.',
    icon: <CreditCard className="w-8 h-8" />,
    color: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
    features: ['Account Performance', 'Transaction Analysis', 'Financial Metrics', 'Balance Trends'],
    examples: 'Revenue Accounts, Expense Accounts, Asset Accounts'
  },
  {
    id: 'classes' as const,
    name: 'Class Dashboard',
    description: 'Monitor class-based performance with profitability analysis, cost tracking, and comparative metrics across different business classes.',
    icon: <Layers className="w-8 h-8" />,
    color: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
    features: ['Class Profitability', 'Cost Analysis', 'Performance Comparison', 'Revenue Attribution'],
    examples: 'Product Lines, Service Categories, Business Units'
  },
  {
    id: 'departments' as const,
    name: 'Department Dashboard',
    description: 'Track departmental KPIs with budget tracking, resource utilization, and performance metrics for organizational units.',
    icon: <Briefcase className="w-8 h-8" />,
    color: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
    features: ['Budget Tracking', 'Resource Utilization', 'Team Performance', 'Cost Management'],
    examples: 'Sales, Marketing, Operations, HR'
  },
  {
    id: 'locations' as const,
    name: 'Location Dashboard',
    description: 'Analyze location-based performance with regional metrics, geographical analytics, and location comparison insights.',
    icon: <MapPin className="w-8 h-8" />,
    color: 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800',
    features: ['Regional Performance', 'Location Comparison', 'Geographic Analytics', 'Local Metrics'],
    examples: 'Offices, Stores, Warehouses, Regions'
  },
  {
    id: 'subsidiaries' as const,
    name: 'Subsidiary Dashboard',
    description: 'Monitor subsidiary performance with consolidation metrics, inter-company analytics, and subsidiary-specific insights.',
    icon: <Building className="w-8 h-8" />,
    color: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
    features: ['Subsidiary Performance', 'Consolidation Metrics', 'Inter-company Analysis', 'Entity Comparison'],
    examples: 'Regional Subsidiaries, Business Entities, Legal Entities'
  },
];

export default function DashboardTypeSelector({
  selectedType,
  onTypeSelect,
}: DashboardTypeSelectorProps) {
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-foreground mb-2">
          Choose Dashboard Type
        </h3>
        <p className="text-muted-foreground">
          Select the type of dashboard you want to create. Each type focuses on different aspects of your financial data.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {dashboardTypes.map((type) => (
          <Card
            key={type.id}
            className={`cursor-pointer transition-all hover:shadow-lg ${
              selectedType === type.id
                ? `${type.color} ring-2 ring-[#0074C7] ring-opacity-50`
                : 'hover:shadow-md'
            } ${type.color}`}
            onClick={() => onTypeSelect(type.id)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg ${type.color}`}>
                  {type.icon}
                </div>
                <div className="flex-1">
                  <CardTitle className="text-lg font-semibold text-foreground mb-1">
                    {type.name}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {type.description}
                  </p>
                </div>
                {selectedType === type.id && (
                  <div className="w-6 h-6 bg-[#0074C7] rounded-full flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </div>
            </CardHeader>

            <CardContent className="pt-0">
              <div className="space-y-3">
                {/* Features */}
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-2">Key Features:</h4>
                  <div className="flex flex-wrap gap-1">
                    {type.features.map((feature, index) => (
                      <Badge
                        key={index}
                        variant="secondary"
                        className={`text-xs ${type.color}`}
                      >
                        {feature}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Examples */}
                <div>
                  <h4 className="text-sm font-medium text-foreground mb-1">Examples:</h4>
                  <p className="text-xs text-muted-foreground">
                    {type.examples}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedType && (
        <div className="mt-6 p-4 bg-[#0074C7]/5 border border-[#0074C7]/20 rounded-lg">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-[#0074C7]" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <h4 className="text-sm font-medium text-[#0074C7]">
              {dashboardTypes.find(t => t.id === selectedType)?.name} Selected
            </h4>
          </div>
          <p className="text-sm text-[#0074C7]/80">
            In the next step, you'll choose the specific {selectedType.slice(0, -1)} for your dashboard.
          </p>
        </div>
      )}
    </div>
  );
}