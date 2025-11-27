"use client";

import React, { useState, useEffect } from "react";
// import { ForecastMethod } from '../utils/forecastingEngine'
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Calculator,
  TrendingUp,
  BarChart3,
  Calendar,
  Play,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Loader2,
  Database,
  Cloud,
  Save,
} from "lucide-react";
import { useForecastSettings } from "../hooks/useForecastSettings";

// Forecast methods configuration
const FORECAST_METHODS = [
  {
    id: "growth",
    name: "Growth Rate",
    description: "Apply consistent percentage growth to historical data",
    icon: TrendingUp,
  },
  {
    id: "moving_average",
    name: "Moving Average",
    description: "Use average of recent periods for stable predictions",
    icon: BarChart3,
  },
  {
    id: "linear_regression",
    name: "Linear Regression",
    description: "Statistical trend analysis for trend-based forecasting",
    icon: Calculator,
  },
  {
    id: "seasonal",
    name: "Seasonal",
    description: "Account for seasonal patterns in your data",
    icon: Calendar,
  },
];

// Statement types configuration
const STATEMENT_TYPES = [
  {
    id: "all",
    name: "All Statements",
    description: "Forecast Profit & Loss, Balance Sheet, and Cash Flow",
  },
  {
    id: "pnl",
    name: "Profit & Loss",
    description: "Forecast revenue, expenses, and profitability",
  },
  {
    id: "balance-sheet",
    name: "Balance Sheet",
    description: "Forecast assets, liabilities, and equity",
  },
  {
    id: "cash-flow",
    name: "Cash Flow",
    description: "Forecast operating, investing, and financing cash flows",
  },
];
interface ForecastControlsProps {
  userId?: string;
  onForecastGenerated?: (data: any) => void;
  isLoading?: boolean;
  hasFinancialData?: boolean; // New prop to check if historical data is available
  dataSource?: "supabase" | "netsuite" | "loading" | "none" | "forecast"; // New prop to track data source
}

export default function ForecastControls({
  userId,
  onForecastGenerated,
  isLoading = false,
  hasFinancialData = false,
  dataSource = "none",
}: ForecastControlsProps) {
  // Use the forecast settings hook
  const {
    settings,
    isLoading: settingsLoading,
    error: settingsError,
    updateSettings,
    updateLastForecast,
    getDefaultForecastMethod,
    getDefaultStatementType,
    getDefaultForecastPeriods,
    getDefaultGrowthRate,
    getDefaultMovingAveragePeriods,
    getDefaultSeasonality,
    getRecentHistory,
  } = useForecastSettings();

  const [selectedMethod, setSelectedMethod] = useState("growth");
  const [selectedStatement, setSelectedStatement] = useState("all");
  const [forecastPeriods, setForecastPeriods] = useState(6);
  const [growthRate, setGrowthRate] = useState(5);
  const [movingAveragePeriods, setMovingAveragePeriods] = useState(3);
  const [seasonality, setSeasonality] = useState("monthly");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastForecast, setLastForecast] = useState<any>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Initialize form with settings when they load
  useEffect(() => {
    if (settings) {
      setSelectedMethod(getDefaultForecastMethod());
      setSelectedStatement(getDefaultStatementType());
      setForecastPeriods(getDefaultForecastPeriods());
      setGrowthRate(getDefaultGrowthRate());
      setMovingAveragePeriods(getDefaultMovingAveragePeriods());
      setSeasonality(getDefaultSeasonality());
    }
  }, [
    settings,
    getDefaultForecastMethod,
    getDefaultStatementType,
    getDefaultForecastPeriods,
    getDefaultGrowthRate,
    getDefaultMovingAveragePeriods,
    getDefaultSeasonality,
  ]);

  // Helper function to get method name
  const getMethodName = (methodId: string) => {
    const method = FORECAST_METHODS.find((m) => m.id === methodId);
    return method ? method.name : "Unknown";
  };

  // Save current settings as defaults
  const handleSaveSettings = async () => {
    if (!settings || !userId) {
      setError("You must be signed in before saving default settings.");
      console.warn("Save settings blocked: missing settings or userId");
      return;
    }

    setIsSavingSettings(true);
    setError(null);

    try {
      const success = await updateSettings({
        user_id: userId,
        default_forecast_method: selectedMethod as any,
        default_statement_type: selectedStatement as any,
        default_forecast_periods: forecastPeriods,
        default_growth_rate: growthRate,
        default_moving_average_periods: movingAveragePeriods,
        default_seasonality: seasonality as any,
      });

      if (success) {
        console.log("✅ Settings saved successfully");
      } else {
        setError("Failed to save settings");
      }
    } catch (err) {
      console.error("Error saving settings:", err);
      setError("Failed to save settings");
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Handle forecast generation
  const handleGenerateForecast = async () => {
    if (!userId || !hasFinancialData) {
      setError("Historical data is required to generate forecasts");
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      // Build the forecast method object according to API expectations
      const forecastMethod = {
        type: selectedMethod as
          | "growth"
          | "moving_average"
          | "linear_regression"
          | "seasonal",
        parameters: {
          ...(selectedMethod === "growth" && { growthRate }),
          ...(selectedMethod === "moving_average" && {
            periods: movingAveragePeriods,
          }),
          ...(selectedMethod === "seasonal" && { seasonality }),
        },
      };

      const response = await fetch("/api/forecast/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId,
          forecastMethod,
          forecastPeriods,
          statementType: selectedStatement,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate forecast");
      }

      const result = await response.json();

      if (result.success) {
        setLastForecast(result.data);
        onForecastGenerated?.(result.data);

        // Update last forecast information in settings
        await updateLastForecast({
          method: getMethodName(selectedMethod),
          periods: forecastPeriods,
          statementType: selectedStatement,
          rangeType: "monthly", // You might want to get this from props
        });
      } else {
        throw new Error(result.error || "Failed to generate forecast");
      }
    } catch (error) {
      console.error("Error generating forecast:", error);
      setError(
        error instanceof Error ? error.message : "Failed to generate forecast"
      );
    } finally {
      setIsGenerating(false);
    }
  };

  // Show loading state for historical data
  if (dataSource === "loading") {
    return (
      <div className="space-y-6">
        {/* Loading State */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 dark:border-blue-800 rounded-xl p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Loader2 className="h-6 w-6 text-blue-600 dark:text-blue-400 animate-spin" />
            </div>
            <div>
              <h3 className="font-semibold text-blue-800 dark:text-blue-300">
                Loading Historical Data
              </h3>
              <p className="text-sm text-blue-700">
                Fetching financial data from your connected sources...
              </p>
            </div>
          </div>

          {/* Loading progress indicators */}
          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <div className="w-2 h-2 bg-blue-50 dark:bg-blue-900/200 rounded-full animate-pulse"></div>
              <span>Checking NetSuite connection...</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <div className="w-2 h-2 bg-blue-50 dark:bg-blue-900/200 rounded-full animate-pulse"></div>
              <span>Retrieving account data...</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-blue-700">
              <div className="w-2 h-2 bg-blue-50 dark:bg-blue-900/200 rounded-full animate-pulse"></div>
              <span>Processing financial statements...</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Show no data state
  if (!hasFinancialData || dataSource === "none") {
    return (
      <div className="space-y-6">
        {/* No Data State */}
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-amber-100 rounded-lg">
              <Database className="h-6 w-6 text-amber-600" />
            </div>
            <div>
              <h3 className="font-semibold text-amber-800">
                No Historical Data Available
              </h3>
              <p className="text-sm text-amber-700">
                Connect your NetSuite account to start forecasting
              </p>
            </div>
          </div>

          <div className="mt-4 p-4 bg-white rounded-lg border border-amber-200">
            <h4 className="font-medium text-amber-800 mb-2">To get started:</h4>
            <ul className="text-sm text-amber-700 space-y-1">
              <li>• Connect your NetSuite account in Settings</li>
              <li>• Ensure you have financial data in NetSuite</li>
              <li>• Wait for data synchronization to complete</li>
              <li>• Refresh the page once connected</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Recent History Section */}
      {/* <div className="bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 dark:border-green-800 rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <BarChart3 className="h-6 w-6 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <h3 className="font-semibold text-green-800 dark:text-green-300">Recent Forecast</h3>
              <p className="text-sm text-green-700">
                {getRecentHistory().description}: {getRecentHistory().methodUsed} ({getRecentHistory().numberOfMonths} months)
              </p>
              <p className="text-xs text-green-600 dark:text-green-400">Last: {getRecentHistory().lastforecast}</p>
            </div>
          </div>
          <Badge variant="outline" className="text-green-700 border-green-300">
            {getRecentHistory().icon} {getRecentHistory().method}
          </Badge>
        </div>
      </div> */}

      {/* Forecast Method Selection */}
      <div>
        <div className="mb-4 p-4 bg-muted rounded-lg border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-1">
            Default Forecasting Method
          </h3>
          <p className="text-sm text-muted-foreground">
            Choose your preferred forecasting approach
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3">
          {FORECAST_METHODS.map((method) => {
            const Icon = method.icon;
            return (
              <div
                key={method.id}
                className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 hover:shadow-md ${
                  selectedMethod === method.id
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-md"
                    : "border-border hover:border-border bg-white"
                }`}
                onClick={() => setSelectedMethod(method.id)}
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`p-3 rounded-lg transition-colors ${
                      selectedMethod === method.id
                        ? "bg-blue-100 text-blue-600 dark:text-blue-400"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-foreground mb-1">
                      {method.name}
                    </h4>
                    <p className="text-sm text-muted-foreground">
                      {method.description}
                    </p>
                  </div>
                  {selectedMethod === method.id && (
                    <div className="p-2 bg-blue-50 dark:bg-blue-900/200 rounded-full">
                      <CheckCircle className="h-4 w-4 text-white" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Method-specific parameters with better styling */}
        {selectedMethod === "growth" && (
          <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
            <Label
              htmlFor="growthRate"
              className="text-sm font-medium text-blue-900 mb-2 block"
            >
              Growth Rate (%)
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id="growthRate"
                type="number"
                value={growthRate}
                onChange={(e) => setGrowthRate(Number(e.target.value))}
                placeholder="5"
                className="w-24 border-blue-300 focus:border-blue-500 focus:ring-blue-500"
              />
              <span className="text-sm text-blue-700">% monthly growth</span>
            </div>
          </div>
        )}
        {selectedMethod === "moving_average" && (
          <div className="mt-4 p-4 bg-green-50 dark:bg-green-900/20 rounded-xl border border-green-200 dark:border-green-800">
            <Label
              htmlFor="periods"
              className="text-sm font-medium text-green-900 mb-2 block"
            >
              Number of Periods
            </Label>
            <div className="flex items-center gap-3">
              <Input
                id="periods"
                type="number"
                value={movingAveragePeriods}
                onChange={(e) =>
                  setMovingAveragePeriods(Number(e.target.value))
                }
                placeholder="3"
                className="w-24 border-green-300 focus:border-green-500 focus:ring-green-500"
                min="2"
                max="12"
              />
              <span className="text-sm text-green-700">months average</span>
            </div>
          </div>
        )}

        {selectedMethod === "seasonal" && (
          <div className="mt-4 p-4 bg-purple-50 rounded-xl border border-purple-200 relative mb-32">
            <Label
              htmlFor="seasonality"
              className="text-sm font-medium text-purple-900 mb-2 block"
            >
              Seasonality Pattern
            </Label>
            <div className="relative">
              <Select value={seasonality} onValueChange={setSeasonality}>
                <SelectTrigger className="w-32 border-purple-300 focus:border-purple-500 focus:ring-purple-500">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent
                  className="z-[99999]"
                  style={{
                    zIndex: 99999,
                  }}
                  position="popper"
                  side="bottom"
                  align="start"
                  sideOffset={20}
                  avoidCollisions={true}
                  collisionPadding={80}
                >
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="yearly">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}
      </div>

      {/* Statement Type Selection - Added extra top margin */}
      <div className="mt-16">
        <div className="mb-4 p-4 bg-muted rounded-lg border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-1">
            Default Financial Statements
          </h3>
          <p className="text-sm text-muted-foreground">
            Choose which statements to include in forecasts by default
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3">
          {STATEMENT_TYPES.map((statement) => (
            <div
              key={statement.id}
              className={`p-4 border-2 rounded-xl cursor-pointer transition-all duration-200 hover:shadow-md ${
                selectedStatement === statement.id
                  ? "border-indigo-500 bg-indigo-50 shadow-md"
                  : "border-border hover:border-border bg-white"
              }`}
              onClick={() => setSelectedStatement(statement.id)}
            >
              <div className="flex items-center gap-4">
                <div
                  className={`p-3 rounded-lg transition-colors ${
                    selectedStatement === statement.id
                      ? "bg-indigo-100 text-indigo-600"
                      : "bg-secondary text-muted-foreground"
                  }`}
                >
                  <BarChart3 className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <h4 className="font-semibold text-foreground mb-1">
                    {statement.name}
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    {statement.description}
                  </p>
                </div>
                {selectedStatement === statement.id && (
                  <div className="p-2 bg-indigo-500 rounded-full">
                    <CheckCircle className="h-4 w-4 text-white" />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Forecast Settings */}
      <div>
        <div className="mb-4 p-4 bg-muted rounded-lg border border-border">
          <h3 className="text-lg font-semibold text-foreground mb-1">
            Default Forecast Period
          </h3>
          <p className="text-sm text-muted-foreground">
            Set the default number of months to forecast
          </p>
        </div>
        <div className="p-4 bg-muted rounded-xl border border-border">
          <div className="flex items-center gap-4">
            <div className="flex-1">
              <Label
                htmlFor="forecastPeriods"
                className="text-sm font-medium text-foreground mb-2 block"
              >
                Number of Months
              </Label>
              <Input
                id="forecastPeriods"
                type="number"
                value={forecastPeriods}
                onChange={(e) => setForecastPeriods(Number(e.target.value))}
                placeholder="6"
                className="w-24"
                min="1"
                max="24"
              />
            </div>
            <div className="text-sm text-muted-foreground">
              <div className="font-medium">Max: 24 months</div>
              <div>Recommended: 6-12</div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="pt-4 border-t border-border space-y-3">
        {/* Save Settings Button */}
        <Button
          onClick={handleSaveSettings}
          disabled={isSavingSettings || !settings || !userId}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          size="lg"
        >
          {isSavingSettings ? (
            <>
              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
              Saving Settings...
            </>
          ) : (
            <>
              <Save className="h-5 w-5 mr-2" />
              Save as Default
            </>
          )}
        </Button>

        {/* Generate Forecast Button */}

        {lastForecast && (
          <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-center gap-2 text-green-700">
              <CheckCircle className="h-4 w-4" />
              <span className="text-sm font-medium">
                Forecast generated successfully!
              </span>
            </div>
          </div>
        )}
      </div>
      {/* Error Display with better styling */}
      {error && (
        <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
          <div className="flex items-center gap-2 text-red-700">
            <AlertCircle className="h-5 w-5" />
            <span className="font-medium">{error}</span>
          </div>
        </div>
      )}

      {/* Forecast Summary with enhanced design */}
      {lastForecast && (
        <div className="bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-700 rounded-xl p-4 border border-border">
          <h3 className="font-semibold text-foreground mb-3 flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Forecast Summary
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-3 bg-white dark:bg-gray-700 rounded-lg border border-border">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {lastForecast.summary?.pnlAccounts || 0}
              </div>
              <div className="text-xs text-muted-foreground">
                P&L Accounts
              </div>
            </div>
            <div className="text-center p-3 bg-white dark:bg-gray-700 rounded-lg border border-border">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                {lastForecast.summary?.balanceSheetAccounts || 0}
              </div>
              <div className="text-xs text-muted-foreground">
                Balance Sheet
              </div>
            </div>
            <div className="text-center p-3 bg-white dark:bg-gray-700 rounded-lg border border-border">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                {lastForecast.summary?.cashFlowAccounts || 0}
              </div>
              <div className="text-xs text-muted-foreground">
                Cash Flow
              </div>
            </div>
            <div className="text-center p-3 bg-white dark:bg-gray-700 rounded-lg border border-border">
              <div className="text-2xl font-bold text-muted-foreground">
                {lastForecast.summary?.forecastPeriods || 0}
              </div>
              <div className="text-xs text-muted-foreground">
                Periods
              </div>
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-border">
            <div className="flex items-center gap-2">
              <Badge
                variant="outline"
                className="bg-blue-50 dark:bg-blue-900/20 text-blue-700 border-blue-200 dark:border-blue-800"
              >
                {getMethodName(lastForecast.summary?.method || "unknown")}
              </Badge>
              <span className="text-sm text-muted-foreground">
                Method used
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
