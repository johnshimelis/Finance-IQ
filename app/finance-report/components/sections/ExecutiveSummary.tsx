import React, { useState } from "react";
import {
  TrendingUp,
  TrendingDown,
  ThumbsUp,
  ThumbsDown,
  DollarSign,
  PiggyBank,
  Wallet,
  Scale,
  Landmark,
  ShieldCheck,
  Edit3,
  Save,
} from "lucide-react";
import EditableCard from "../EditableCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useEffect } from "react";

export type Trend = "up" | "down" | "neutral";

export interface SummaryItem {
  id: string;
  label: string; // e.g., "REVENUE"
  title: string; // e.g., "Revenue $1,152,583"
  subtitle?: string; // e.g., "(Last month $900,457)"
  description: string; // body copy
  trend: Trend; // controls icon + color
  icon?: string; // icon name as string

}

export interface ExecutiveSummaryProps {
  canEdit?: boolean
  loggedIn?: boolean
  heading?: string;
  items: SummaryItem[];
  className?: string;
  isEditable?: boolean;
  onItemUpdate?: (itemId: string, field: 'title' | 'subtitle' | 'description', value: string) => void;
}

const trendConfig: Record<Trend, { tint: string; icon: React.ReactNode; badgeText: string }> = {
  up: {
    tint: "text-emerald-600 dark:text-emerald-400",
    icon: <ThumbsUp className="h-4 w-4" aria-hidden />,
    badgeText: "Positive",
  },
  down: {
    tint: "text-rose-600 dark:text-rose-400",
    icon: <ThumbsDown className="h-4 w-4" aria-hidden />,
    badgeText: "Negative",
  },
  neutral: {
    tint: "text-muted-foreground",
    icon: <TrendingUp className="h-4 w-4" aria-hidden />,
    badgeText: "Neutral",
  },
};

const iconMap: Record<string, React.ReactNode> = {
  DollarSign: <DollarSign className="h-4 w-4" />,
  TrendingUp: <TrendingUp className="h-4 w-4" />,
  TrendingDown: <TrendingDown className="h-4 w-4" />,
  Wallet: <Wallet className="h-4 w-4" />,
  PiggyBank: <PiggyBank className="h-4 w-4" />,
  Scale: <Scale className="h-4 w-4" />,
  Landmark: <Landmark className="h-4 w-4" />,
  ShieldCheck: <ShieldCheck className="h-4 w-4" />,
};

function SoftDivider() {
  return <div className="h-px w-full bg-border" />;
}

// EditableItem component following the same pattern as EditableContent
function EditableItem({ 
  item, 
  onUpdate, 
  isEditable = false,
  loggedIn = true,
  canEdit = false
}: { 
  item: SummaryItem; 
  onUpdate?: (itemId: string, field: 'title' | 'subtitle' | 'description', value: string) => void;
  isEditable?: boolean;
  loggedIn?: boolean;
  canEdit?: boolean;
}) {
  const [editingField, setEditingField] = useState<'title' | 'subtitle' | 'description' | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleEdit = (field: 'title' | 'subtitle' | 'description') => {
    setEditingField(field);
    setEditValue(item[field] || '');
  };

  const handleSave = () => {
    if (editingField && onUpdate) {
      onUpdate(item.id, editingField, editValue);
    }
    setEditingField(null);
  };

  const handleCancel = () => {
    setEditingField(null);
    setEditValue(item[editingField!] || '');
  };

  const renderEditableField = (loggedIn: boolean, field: 'title' | 'subtitle' | 'description', value: string, className: string, placeholder: string) => {
    if (editingField === field) {
      return (
        <div className="space-y-2 w-full">
          { loggedIn && canEdit && field === 'description' ? (
            <Textarea
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className={`${className} min-h-[80px] react-grid-no-drag`}
              rows={3}
              autoFocus
            />
          ) : (
            loggedIn && canEdit && <Input
              value={editValue}
              onChange={(e) => setEditValue(e.target.value)}
              className={`${className} react-grid-no-drag`}
              autoFocus
            />
          )}
          {loggedIn && canEdit && <div className="flex gap-2 justify-start react-grid-no-drag">
            <Button
              size="sm"
              className="react-grid-no-drag"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                e.nativeEvent.stopImmediatePropagation()
                handleSave()
              }}
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
              }}
            >
              <Save className="w-3 h-3 mr-1" />
              Save
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="react-grid-no-drag"
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                e.nativeEvent.stopImmediatePropagation()
                handleCancel()
              }}
              onMouseDown={(e) => {
                e.preventDefault()
                e.stopPropagation()
              }}
            >
              Cancel
            </Button>
          </div>
    }
        </div>
      );
    }

    return (
      <div className="group/editable relative react-grid-no-drag">
        <div
          className={`${className} ${isEditable && loggedIn ? 'cursor-pointer hover:bg-muted hover:bg-opacity-50 transition-colors duration-200 p-1 rounded min-h-[2rem] pr-6' : 'p-1 rounded min-h-[2rem]'} react-grid-no-drag`}
          onClick={(e) => {
            if (isEditable && loggedIn) {
              e.preventDefault()
              e.stopPropagation()
              e.nativeEvent.stopImmediatePropagation()
              handleEdit(field)
            }
          }}
          onMouseDown={(e) => {
            if (isEditable && loggedIn) {
              e.preventDefault()
              e.stopPropagation()
            }
          }}
          title={isEditable && loggedIn ? "Click to edit" : ""}
        >
          {value || (field === 'subtitle' ? '' : placeholder)}
        </div>
        {isEditable && loggedIn && canEdit && (
          <Button
            size="sm"
            variant="ghost"
            className="absolute top-1/2 -translate-y-1/2 right-1 h-5 w-5 p-0 bg-background/80 dark:bg-background/80 hover:bg-background dark:hover:bg-background border border-border dark:border-border shadow-sm opacity-0 group-hover/editable:opacity-100 transition-opacity duration-200 react-grid-no-drag"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              e.nativeEvent.stopImmediatePropagation()
              handleEdit(field)
            }}
            onMouseDown={(e) => {
              e.preventDefault()
              e.stopPropagation()
            }}
            title="Edit this content"
          >
            <Edit3 className="w-3 h-3" />
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="-mt-0.5">
      <div className="text-xs sm:text-sm font-semibold tracking-wider text-muted-foreground">{item.label}</div>
      <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
        {renderEditableField(loggedIn, 'title', item.title, 'font-semibold text-foreground', 'Enter title')}
        {renderEditableField(loggedIn, 'subtitle', item.subtitle || '', 'text-sm text-muted-foreground', 'Add subtitle (optional)')}
      </div>

     <div>

{renderEditableField(loggedIn, 'description', item.description, 'mt-1 text-sm leading-5 text-foreground', 'Enter description')}

     </div>


    </div>
  );
}

export default function ExecutiveSummary({ 
  canEdit,
  heading = "Executive Summary", 
  items, 
  className,
  isEditable = false,
  onItemUpdate,
  loggedIn = true
}: ExecutiveSummaryProps) {

  useEffect(() => {
    console.log("items in executive summary", items);
    console.log("heading",heading);
    console.log("canEdit",canEdit);
    console.log("onItemUpdate",onItemUpdate);

  }, []);
  return (
    <section className={`w-full ${className ?? ""}`} aria-labelledby="exec-sum-heading">
      <header className="mb-6">
        {/* <h2 id="exec-sum-heading" className="text-3xl font-semibold tracking-tight text-slate-900">
          {heading}
        </h2> */}
      </header>

      <SoftDivider />

      <ul className="mt-4 space-y-4 w-full">
        {items.map((item, idx) => {
          const cfg = trendConfig[item.trend];
          const iconElement = item.icon ? iconMap[item.icon] : cfg.icon;

          return (
                <li key={item.id} className="grid grid-cols-[28px_1fr] gap-3 react-grid-no-drag">
              {/* Leading trend glyph */}
              <div className={`flex h-7 w-7 items-center justify-center rounded-full ring-1 ring-inset ${
                item.trend === "up" ? "bg-emerald-50 dark:bg-emerald-900/20 ring-emerald-200 dark:ring-emerald-800" : 
                item.trend === "down" ? "bg-rose-50 dark:bg-rose-900/20 ring-rose-200 dark:ring-rose-800" : 
                "bg-muted ring-border"
              }`}>
                <span className={cfg.tint}>{cfg.icon}</span>
              </div>

              {/* Text block - now editable */}
              <EditableItem 
                loggedIn={loggedIn}
                canEdit={canEdit}
                item={item} 
                onUpdate={onItemUpdate}
                isEditable={isEditable}
              />

              {/* Divider between rows */}
              {idx < items.length - 1 && (
                <div className="col-span-2 mt-3">
                  <SoftDivider />
                </div>
              )}
            </li>

          );
        })}
      </ul>
    </section>
  );
}

// --- Example usage ---
// Drop this into any page or parent component
export function ExampleExecutiveSummary() {
  const items: SummaryItem[] = [
    {
      id: "revenue",
      label: "REVENUE",
      title: "Revenue $1,152,583",
      subtitle: "(Last month $900,457)",
      description: "Positive trend upwards.",
      trend: "up",
      icon: "DollarSign", // optional
    },
    {
      id: "profitability",
      label: "PROFITABILITY",
      title: "Profitability Ratio -15.31%",
      subtitle: "(Last month -34.47%)",
      description:
        "Positive trend upwards. Strategies to improve profitability include: increasing price, increasing sales volume, reducing cost of sales and reducing operating expenses.",
      trend: "up",
      icon: "TrendingUp",
    },
    {
      id: "working-capital",
      label: "WORKING CAPITAL",
      title: "Cash Conversion Cycle -7 days",
      subtitle: "(Last month -31 days)",
      description:
        "Negative trend upwards. Strategies to improve cash conversion include: collecting debt faster, reducing inventory levels, billing work in progress faster and paying creditors slower.",
      trend: "down",
      icon: "Wallet",
    },
    {
      id: "cash-flow",
      label: "CASH FLOW",
      title: "Free Cash Flow ($648,967)",
      description:
        "Free Cash Flow is negative. After paying its operating expenses and capital expenditure investments the business has not generated positive cash flow.",
      trend: "down",
      icon: "PiggyBank",
    },
    {
      id: "marginal-cash-flow",
      label: "MARGINAL CASH FLOW",
      title: "Net Variable Cash Flow 35.91%",
      description:
        "Net variable cash flow is positive. The business will generate cash from each additional $1 of products or services that the business sells.",
      trend: "up",
      icon: "Scale",
    },
    {
      id: "debt",
      label: "DEBT",
      title: "Net Debt $2,102,460",
      subtitle: "(Last month $1,560,778)",
      description: "Net debt levels have risen.",
      trend: "down",
      icon: "Landmark",
    },
    {
      id: "coverage",
      label: "COVERAGE",
      title: "Interest Cover -60.93 times",
      description: "Operating profits are insufficient to cover interest payments.",
      trend: "down",
      icon: "ShieldCheck",
    },
  ];

  return (
    <div className="mx-auto max-w-3xl p-6">
      <ExecutiveSummary items={items} />
    </div>
  );
} 