"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { X } from "lucide-react";
import { useBoardFinanceContext } from "./BoardFinanceContext";

export type DimensionType =
  | "accounts"
  | "subsidiaries"
  | "locations"
  | "departments"
  | "classes";

export interface TopAccountsEditState {
  periodKey?: string;
  comparisonEnabled?: boolean;
  comparisonPeriodKey?: string | null;
  listMode?: "top" | "bottom";
  dimensionType?: DimensionType;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  value: TopAccountsEditState;
  onApply: (next: TopAccountsEditState) => void;
  periodKeys?: string[];
}

export default function DashboardTopAccountsEditDrawer({
  isOpen,
  onClose,
  value,
  onApply,
  periodKeys: propPeriodKeys,
}: Props) {
  const { rawFinancialData } = useBoardFinanceContext();

  const [state, setState] = React.useState<TopAccountsEditState>(value);
  React.useEffect(() => setState(value), [value]);

  const periodKeys = React.useMemo(() => {
    // Use prop if provided, otherwise fall back to context
    if (propPeriodKeys && propPeriodKeys.length > 0) {
      return propPeriodKeys;
    }
    if (!rawFinancialData) return [] as string[];
    return Object.keys(rawFinancialData)
      .filter((k) => /-\d{4}$/.test(k))
      .sort((a, b) => {
        const toDate = (key: string) => {
          const [m, y] = key.split("-");
          const months = [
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
          return new Date(parseInt(y), months.indexOf(m.toLowerCase()));
        };
        return toDate(a).getTime() - toDate(b).getTime();
      })
      .reverse();
  }, [propPeriodKeys, rawFinancialData]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <div className="flex-1 bg-black bg-opacity-25 z-40" onClick={onClose} />
      <div className="w-[400px] bg-card shadow-2xl z-50 flex flex-col border-l border-gray-100">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h3 className="text-base font-semibold text-foreground">
            Configure List
          </h3>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-5">
            <div>
              <Label className="mb-1 block">Base period</Label>
              <Select
                value={state.periodKey || periodKeys[0]}
                onValueChange={(v) => setState((s) => ({ ...s, periodKey: v }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select period" />
                </SelectTrigger>
                <SelectContent>
                  {periodKeys.map((k) => (
                    <SelectItem key={k} value={k}>
                      {k}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center justify-between">
              <Label htmlFor="cmp" className="mr-3">
                Compare with another period
              </Label>
              <Switch
                id="cmp"
                checked={!!state.comparisonEnabled}
                onCheckedChange={(v) =>
                  setState((s) => ({
                    ...s,
                    comparisonEnabled: v,
                    comparisonPeriodKey: v
                      ? s.comparisonPeriodKey || periodKeys[1] || null
                      : null,
                  }))
                }
              />
            </div>
            {state.comparisonEnabled ? (
              <div>
                <Label className="mb-1 block">Comparison period</Label>
                <Select
                  value={state.comparisonPeriodKey || ""}
                  onValueChange={(v) =>
                    setState((s) => ({ ...s, comparisonPeriodKey: v }))
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select period" />
                  </SelectTrigger>
                  <SelectContent>
                    {periodKeys
                      .filter((k) => k !== state.periodKey)
                      .map((k) => (
                        <SelectItem key={k} value={k}>
                          {k}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}

            <div>
              <Label className="mb-1 block">Listing</Label>
              <RadioGroup
                value={state.listMode || "top"}
                onValueChange={(v) =>
                  setState((s) => ({ ...s, listMode: v as "top" | "bottom" }))
                }
                className="grid grid-cols-2 gap-2"
              >
                <div className="flex items-center space-x-2 p-2 border rounded-md">
                  <RadioGroupItem id="top10" value="top" />
                  <Label htmlFor="top10">Top 10</Label>
                </div>
                <div className="flex items-center space-x-2 p-2 border rounded-md">
                  <RadioGroupItem id="bottom10" value="bottom" />
                  <Label htmlFor="bottom10">Bottom 10</Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label className="mb-1 block">Dimension</Label>
              <Select
                value={state.dimensionType || "accounts"}
                onValueChange={(v) =>
                  setState((s) => ({ ...s, dimensionType: v as DimensionType }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select dimension" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="accounts">Accounts</SelectItem>
                  <SelectItem value="subsidiaries">Subsidiary</SelectItem>
                  <SelectItem value="locations">Location</SelectItem>
                  <SelectItem value="departments">Department</SelectItem>
                  <SelectItem value="classes">Class</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-gray-100 p-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={() => {
              onApply(state);
              onClose();
            }}
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
