"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import {
  Database,
  Calendar,
  Clock,
  Settings,
  BarChart3,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Loader2,
  Trash2,
  Edit3,
  Plus,
  Target,
  Activity,
  DollarSign,
  PlayCircle,
  Monitor,
  Building2,
  RotateCcw,
  Unlink,
} from "lucide-react";
import { useDataFetchOAuth2 } from "@/app/hooks/useDataFetchOAuth2";
import { syncAllTablesData } from "@/app/utils/tablesSyncUtils";
import { useFinancialDataStorage } from "@/app/hooks/useFinancialDataStorage";
import { toast } from "sonner";
import { useLoading } from "@/app/context/LoadingContext";
import { createClient } from "@/utils/supabase/client";
import NetSuiteConnectionStatus from "./NetSuiteConnectionStatus";
import Link from "next/link";
import { FeedbackButton } from "@/components/ui/feedback-button";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { storeFinancialData } from "@/app/lib/actions/financial-data";
import { deleteFinancialDataForUser } from "@/app/lib/supabase";
import { useBackgroundSync } from "@/app/context/BackgroundSyncContext";
import { useDateContext } from "@/app/context/DateContext";

interface LoadingOverlayProps {
  message: string;
  progress?: number;
  currentMonth?: string;
  onSyncInBackground?: () => void;
}

function LoadingOverlay({
  message,
  progress,
  currentMonth,
  onSyncInBackground,
}: LoadingOverlayProps) {
  useEffect(() => {
    console.log("progress", progress);
    console.log("message", message);
  }, []);

  return (
    <div className="fixed inset-0 bg-white/90 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-sm sm:w-80 shadow-lg">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col items-center space-y-4">
            <div className="w-12 h-12 bg-[#0074C7] rounded-lg flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-white animate-spin" />
            </div>

            <div className="text-center space-y-2">
              <h3 className="font-semibold text-slate-800 text-lg">
                {/* {message} */}
              </h3>
              {currentMonth && (
                <p className="text-sm text-slate-200 dark:text-slate-400">
                  Processing {currentMonth}
                </p>
              )}
            </div>

            {progress !== undefined && (
              <div className="w-full space-y-2">
                <Progress value={progress} className="h-2" />
                <p className="text-xs text-slate-500 text-center">
                  {progress}% complete
                </p>
              </div>
            )}

            {onSyncInBackground && (
              <Button
                onClick={onSyncInBackground}
                variant="outline"
                className="w-full mt-4 border-border text-foreground hover:bg-muted"
              >
                <Monitor className="w-4 h-4 mr-2" />
                Sync Data in Background
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function UpdateSourceData() {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonthIndex = currentDate.getMonth();

  const { setLoading, setLoadingMessage } = useLoading();
  const {
    selectedInstance,
    instances,
    loading: contextLoading,
  } = useNetSuiteInstance();
  const { setDateRange: setDateContextRange } = useDateContext();

  const generateDefaultStartDate = () => {
    return `january-2021`;
  };

  const generateDefaultEndDate = () => {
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
    return `${months[currentMonthIndex]}-${currentYear}`;
  };

  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [startDate, setStartDate] = useState(generateDefaultStartDate());
  const [endDate, setEndDate] = useState(generateDefaultEndDate());
  const [dateRange, setDateRange] = useState(
    `January 2021 - ${new Date().toLocaleString("default", {
      month: "long",
    })} ${currentYear}`
  );
  const [lastUpdated, setLastUpdated] = useState("Never");
  const [lastUpdatedFull, setLastUpdatedFull] = useState("Never");
  const [hasDateRange, setHasDateRange] = useState(false);
  const [shouldFetch, setShouldFetch] = useState(false);
  const [monthlyData, setMonthlyData] = useState<Record<string, any>>({});
  const [processingMonths, setProcessingMonths] = useState(false);
  const [backgroundSyncing, setBackgroundSyncing] = useState(false);
  const [currentMonth, setCurrentMonth] = useState("");
  const [userId, setUserId] = useState("");
  const [savedToSupabase, setSavedToSupabase] = useState(false);
  const [dataAlreadySaved, setDataAlreadySaved] = useState(false);
  const dataFingerprint = useRef<string>("");
  const [initialLoading, setInitialLoading] = useState(true);
  const hasInitializedData = useRef(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteSuccessful, setDeleteSuccessful] = useState(false);
  const [netsuiteConnected, setNetsuiteConnected] = useState(false);
  const [userCompanyName, setUserCompanyName] = useState("");
  const [fetchProgress, setFetchProgress] = useState(0);
  const [backgroundSyncProgress, setBackgroundSyncProgress] = useState(0);
  const [backgroundSyncCurrentMonth, setBackgroundSyncCurrentMonth] =
    useState("");
  const syncAbortController = useRef<AbortController | null>(null);
  const [switchToBackground, setSwitchToBackground] = useState(false);
  const [failedMonths, setFailedMonths] = useState<string[]>([]);
  const pendingMonthsRef = useRef<Set<string>>(new Set());
  const completedMonthsRef = useRef<Set<string>>(new Set());
  const incrementalSaveEnabled = true;
  const [connectionLoading, setConnectionLoading] = useState(false);
  const [disconnectModalOpen, setDisconnectModalOpen] = useState(false);
  const [disconnectLoading, setDisconnectLoading] = useState(false);

  const {
    storeData,
    isStoring,
    error: storageError,
    lastStoredData,
  } = useFinancialDataStorage(userId, selectedInstance?.id);

  const companyName = userCompanyName || "Your Company";
  const {
    start: startGlobalSync,
    markCompleted: markGlobalCompleted,
    markFailed: markGlobalFailed,
    setCurrent: setGlobalCurrent,
    stop: stopGlobalSync,
  } = useBackgroundSync();

  // Instance-specific data storage function
  const storeInstanceData = async (financialData: Record<string, any[]>) => {
    if (!selectedInstance?.id) {
      throw new Error("No NetSuite instance selected");
    }

    if (!userId) {
      throw new Error("User ID is required for storing financial data");
    }

    const dataToStore = {
      userId,
      instanceId: selectedInstance.id,
      companyName: selectedInstance.netsuite_company || companyName,
      dateRange,
      startDate,
      endDate,
      lastUpdated: lastUpdatedFull,
      financialData,
    };

    // Store in instance-specific table
    const result = await storeFinancialData(dataToStore);

    if (!result.success) {
      throw new Error("Failed to store instance-specific financial data");
    }

    return { success: true, data: dataToStore };
  };

  const {
    data,
    loading,
    error,
    fetchData,
    reset,
    isBackgroundOperationActive,
    cancelBackgroundOperation,
  } = useDataFetchOAuth2<any>({
    onSuccess: (response: any) => {
      if (currentMonth) {
        const itemsOnly = response && response.items ? response.items : [];

        setMonthlyData((prev) => {
          const updated = {
            ...prev,
            [currentMonth]: itemsOnly,
          };
          return updated;
        });
      }
    },
    onError: (error: string) => {
      console.error(
        `Error fetching financial data for ${currentMonth}:`,
        error
      );
    },
  });

  const getFinancialQuery = useCallback((month: string, year: string) => {
    const monthMap: Record<string, string> = {
      january: "01",
      february: "02",
      march: "03",
      april: "04",
      may: "05",
      june: "06",
      july: "07",
      august: "08",
      september: "09",
      october: "10",
      november: "11",
      december: "12",
    };

    const monthNumber = monthMap[month.toLowerCase()] || month;
    const startDate = `${monthNumber}/01/${year}`;
    const lastDay = new Date(
      parseInt(year),
      parseInt(monthNumber),
      0
    ).getDate();
    const endDate = `${monthNumber}/${lastDay}/${year}`;

    return `-- Main Financials (Balance Sheet and Income Statement)
SELECT
        a.id AS account_id,
        CASE
                WHEN tal.accounttype IN (
                        'Bank', 'Accounts Receivable', 'Other Asset', 'Other Current Asset', 'Fixed Asset',
                        'Deferred Expense', 'Accounts Payable', 'Other Current Liability', 'Deferred Revenue',
                        'Equity', 'Non Posting'
                ) THEN 'Balance Sheet'
                WHEN tal.accounttype IN (
                        'Income', 'COGS', 'Expense', 'Other Expense', 'Other Income'
                ) THEN 'Income Statement'
                ELSE 'Balance Sheet'
        END AS statement,
        tal.accounttype AS account_type,
        CASE
                WHEN INSTR(a.acctname, ':') > 0 THEN SUBSTR(a.acctname, INSTR(a.acctname, ':') + 2)
                ELSE a.acctname
        END AS account_name,
        a.acctnumber AS account_number,
        SUM(
                CASE
                        WHEN tal.accounttype IN (
                                'Other Income', 'Accounts Payable', 'Credit Card', 'Other Current Liability',
                                'Long Term Liability', 'Deferred Revenue'
                        ) THEN -1 * tal.amount * CASE WHEN s.currency = ps.currency THEN 1 ELSE cr.exchangerate END
                        ELSE tal.amount * CASE WHEN s.currency = ps.currency THEN 1 ELSE cr.exchangerate END
                END
        ) AS balance,
        cl.name AS class_name,
        d.name AS department_name,
        s.name AS subsidiary_name,
        l.name AS location_name
FROM
        transactionaccountingline tal
        JOIN transactionline tl ON tal.transactionline = tl.id AND tal.transaction = tl.transaction
        LEFT JOIN classification cl ON tl.class = cl.id
        LEFT JOIN department d ON tl.department = d.id
        LEFT JOIN account a ON tal.account = a.id
        LEFT JOIN location l ON tl.location = l.id
        JOIN transaction t ON tal.transaction = t.id
        JOIN accountingperiod ap ON t.postingperiod = ap.id
        JOIN subsidiary s ON s.id = t.subsidiary
        JOIN subsidiary ps ON ps.id = '1'
        JOIN currencyRate cr ON t.currency = cr.id
        AND baseCurrency = ps.currency
WHERE
        tal.posting = 'T'
        AND tal.amount != 0
        AND (
                (
                        tal.accounttype IN (
                                'Income', 'COGS', 'Expense', 'Other Expense', 'Other Income'
                        )
                        AND ap.startdate >= TO_DATE('${startDate}', 'MM/DD/YYYY')
                        AND ap.enddate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
                )
                OR (
                        tal.accounttype NOT IN (
                                'Income', 'COGS', 'Expense', 'Other Expense', 'Other Income'
                        )
                        AND ap.startdate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
                )
        )
GROUP BY
        a.id, a.acctnumber, tal.accounttype,
        CASE
                WHEN tal.accounttype IN (
                        'Bank', 'Accounts Receivable', 'Other Asset', 'Other Current Asset', 'Fixed Asset',
                        'Deferred Expense', 'Accounts Payable', 'Other Current Liability', 'Deferred Revenue',
                        'Equity', 'Non Posting'
                ) THEN 'Balance Sheet'
                WHEN tal.accounttype IN (
                        'Income', 'COGS', 'Expense', 'Other Expense', 'Other Income'
                ) THEN 'Income Statement'
                ELSE 'Balance Sheet'
        END,
        CASE
                WHEN INSTR(a.acctname, ':') > 0 THEN SUBSTR(a.acctname, INSTR(a.acctname, ':') + 2)
                ELSE a.acctname
        END,
        cl.name, d.name, s.name, l.name

UNION ALL
-- Net Income
SELECT
        NULL AS account_id,
        'Net Income' AS statement,
        NULL AS account_type,
        NULL AS account_name,
        NULL AS account_number,
        SUM(
                CASE
                        WHEN tal.accounttype IN (
                                'Other Income', 'Accounts Payable', 'Credit Card', 'Other Current Liability',
                                'Long Term Liability', 'Deferred Revenue'
                        ) THEN -1 * tal.amount * CASE WHEN s.currency = ps.currency THEN 1 ELSE cr.exchangerate END
                        ELSE tal.amount * CASE WHEN s.currency = ps.currency THEN 1 ELSE cr.exchangerate END
                END
        ) AS balance,
        COALESCE(cl.name, '(No Class)') AS class_name,
        COALESCE(d.name, '(No Department)') AS department_name,
        COALESCE(s.name, '(No Subsidiary)') AS subsidiary_name,
        COALESCE(l.name, '(No Location)') AS location_name
FROM
        transactionaccountingline tal
        JOIN transactionline tl ON tal.transactionline = tl.id AND tal.transaction = tl.transaction
        LEFT JOIN classification cl ON tl.class = cl.id
        LEFT JOIN department d ON tl.department = d.id
        LEFT JOIN location l ON tl.location = l.id
        LEFT JOIN subsidiary s ON s.id = tl.subsidiary
        JOIN transaction t ON tal.transaction = t.id
        JOIN accountingperiod ap ON t.postingperiod = ap.id
        JOIN subsidiary ps ON ps.id = '1'
        JOIN currencyRate cr ON t.currency = cr.id
        AND baseCurrency = ps.currency
WHERE
        tal.posting = 'T'
        AND tal.amount != 0
        AND tal.accounttype IN (
                'Income', 'COGS', 'Expense', 'Other Expense', 'Other Income'
        )
        AND ap.startdate >= TO_DATE('${startDate}', 'MM/DD/YYYY')
        AND ap.enddate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
GROUP BY
        COALESCE(cl.name, '(No Class)'), COALESCE(d.name, '(No Department)'),
        COALESCE(s.name, '(No Subsidiary)'), COALESCE(l.name, '(No Location)')

UNION ALL
-- Retained Earnings
SELECT
        NULL AS account_id,
        'Retained Earnings' AS statement,
        NULL AS account_type,
        NULL AS account_name,
        NULL AS account_number,
        -1 * SUM(
                CASE
                        WHEN tal.accounttype IN (
                                'Other Income', 'Accounts Payable', 'Credit Card', 'Other Current Liability',
                                'Long Term Liability', 'Deferred Revenue'
                        ) THEN -1 * tal.amount * CASE WHEN s.currency = ps.currency THEN 1 ELSE cr.exchangerate END
                        ELSE tal.amount * CASE WHEN s.currency = ps.currency THEN 1 ELSE cr.exchangerate END
                END
        ) AS balance,
        COALESCE(cl.name, '(No Class)') AS class_name,
        COALESCE(d.name, '(No Department)') AS department_name,
        COALESCE(s.name, '(No Subsidiary)') AS subsidiary_name,
        COALESCE(l.name, '(No Location)') AS location_name
FROM
        transactionaccountingline tal
        JOIN transactionline tl ON tal.transactionline = tl.id AND tal.transaction = tl.transaction
        LEFT JOIN classification cl ON tl.class = cl.id
        LEFT JOIN department d ON tl.department = d.id
        LEFT JOIN location l ON tl.location = l.id
        LEFT JOIN subsidiary s ON s.id = tl.subsidiary
        JOIN transaction t ON tal.transaction = t.id
        JOIN accountingperiod ap ON t.postingperiod = ap.id
        JOIN subsidiary ps ON ps.id = '1'
        JOIN currencyRate cr ON t.currency = cr.id AND baseCurrency = ps.currency
WHERE
        tal.posting = 'T'
        AND tal.amount <> 0
        AND (
                (
                        tal.accounttype IN (
                                'Income', 'COGS', 'Expense', 'Other Expense', 'Other Income'
                        )
                        AND ap.startdate >= TO_DATE('${startDate}', 'MM/DD/YYYY')
                        AND ap.enddate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
                )
                OR (
                        tal.accounttype NOT IN (
                                'Income', 'COGS', 'Expense', 'Other Expense', 'Other Income'
                        )
                        AND ap.startdate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
                )
        )
GROUP BY
        COALESCE(cl.name, '(No Class)'), COALESCE(d.name, '(No Department)'),
        COALESCE(s.name, '(No Subsidiary)'), COALESCE(l.name, '(No Location)')`;
  }, []);

  const generateMonthsInRange = useCallback(() => {
    const [startMonth, startYear] = startDate.split("-");
    const [endMonth, endYear] = endDate.split("-");

    const monthMap: Record<string, number> = {
      january: 0,
      february: 1,
      march: 2,
      april: 3,
      may: 4,
      june: 5,
      july: 6,
      august: 7,
      september: 8,
      october: 9,
      november: 10,
      december: 11,
    };

    const startDate1 = new Date(
      parseInt(startYear),
      monthMap[startMonth.toLowerCase()]
    );
    // Fix: Set endDate1 to the last day of the end month to ensure inclusivity
    const endDate1 = new Date(
      parseInt(endYear),
      monthMap[endMonth.toLowerCase()] + 1,
      0
    );

    const months = [];
    const currentDate = new Date(startDate1);

    while (currentDate <= endDate1) {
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
      const year = currentDate.getFullYear();
      const month = monthNames[currentDate.getMonth()];

      months.push(`${month}-${year}`);
      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    return months;
  }, [startDate, endDate]);

  const fetchFinancialDataBackground = useCallback(async () => {
    if (!hasDateRange) {
      toast.error("Please select a date range first");
      return;
    }

    // Always clear existing data before sync to ensure clean slate
    console.log("Clearing existing data before sync...");
    try {
      await deleteFinancialDataForUser(userId, selectedInstance?.id);
      console.log("Data cleared successfully before sync");
    } catch (error) {
      console.error("Failed to clear existing data:", error);
      toast.error("Failed to clear existing data");
      return;
    }

    if (!netsuiteConnected) {
      toast.error("NetSuite connection required for data sync");
      return;
    }

    // Create abort controller for this sync operation
    syncAbortController.current = new AbortController();

    setMonthlyData({});
    setSavedToSupabase(false);
    setDataAlreadySaved(false);
    dataFingerprint.current = "";
    setBackgroundSyncProgress(0);
    setBackgroundSyncing(true);
    setFailedMonths([]);

    const months = generateMonthsInRange();
    startGlobalSync(months, selectedInstance?.id);
    pendingMonthsRef.current = new Set(months);
    completedMonthsRef.current.clear();
    const allMonthlyData: Record<string, any[]> = {};
    const operationId = `sync-${Date.now()}`;

    try {
      for (let i = 0; i < months.length; i++) {
        // Check if sync was cancelled
        if (syncAbortController.current?.signal.aborted) {
          console.log("Background sync was cancelled by user");
          setBackgroundSyncing(false);
          setBackgroundSyncProgress(0);
          setBackgroundSyncCurrentMonth("");
          return;
        }

        const monthYear = months[i];
        setGlobalCurrent(monthYear);
        const [month, year] = monthYear.split("-");
        const progress = Math.round(((i + 1) / months.length) * 100);

        setBackgroundSyncCurrentMonth(monthYear);
        setBackgroundSyncProgress(progress);

        const query = getFinancialQuery(month, year);

        try {
          const response = await fetchData({
            url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
            method: "POST",
            body: { q: query },
            instanceId: selectedInstance?.id,
            backgroundOperation: true,
            operationId: `${operationId}-${monthYear}`,
          });

          const itemsOnly =
            response && response.data && response.data.items
              ? response.data.items
              : [];

          allMonthlyData[monthYear] = itemsOnly;

          setMonthlyData((prev) => ({
            ...prev,
            [monthYear]: itemsOnly,
          }));

          // Incremental save to Supabase per month
          if (incrementalSaveEnabled && itemsOnly) {
            try {
              const now = new Date();
              const inProgressLastUpdated = `Just now (${now.getDate()}${getDaySuffix(
                now.getDate()
              )} ${getMonthName(
                now.getMonth()
              )} ${now.getFullYear()} ${formatTime(now)})`;
              await storeInstanceData({ [monthYear]: itemsOnly });
              setSavedToSupabase(true);
              completedMonthsRef.current.add(monthYear);
              pendingMonthsRef.current.delete(monthYear);
              markGlobalCompleted(monthYear);
              setLastUpdated("In progress");
              setLastUpdatedFull(inProgressLastUpdated);
            } catch (saveErr) {
              console.error("Incremental save failed for", monthYear, saveErr);
            }
          }
        } catch (err) {
          console.error(`Error fetching data for ${monthYear}:`, err);
          setFailedMonths((prev) => Array.from(new Set([...prev, monthYear])));
          pendingMonthsRef.current.delete(monthYear);
          markGlobalFailed(monthYear);
        }

        await new Promise((resolve) => setTimeout(resolve, 300));
      }

      setBackgroundSyncCurrentMonth("");

      // Finalize metadata (we saved incrementally already)
      if (Object.keys(allMonthlyData).length > 0) {
        const now = new Date();
        setLastUpdated("Just now");
        setLastUpdatedFull(
          `Just now (${now.getDate()}${getDaySuffix(
            now.getDate()
          )} ${getMonthName(now.getMonth())} ${now.getFullYear()} ${formatTime(
            now
          )})`
        );
      }
      stopGlobalSync();
    } catch (error) {
      console.error("Background sync process encountered an error:", error);
      toast.error("Sync process encountered an error");
    } finally {
      setBackgroundSyncing(false);
      setBackgroundSyncProgress(0);
      setBackgroundSyncCurrentMonth("");
      syncAbortController.current = null;
    }
  }, [
    startDate,
    endDate,
    fetchData,
    getFinancialQuery,
    hasDateRange,
    generateMonthsInRange,
    storeInstanceData,
    userCompanyName,
    dateRange,
    lastUpdatedFull,
    netsuiteConnected,
    selectedInstance,
    companyName,
  ]);

  const continueInBackground = useCallback(
    async (remainingMonths: string[], existingData: Record<string, any[]>) => {
      // Store the existing data first
      setMonthlyData(existingData);

      // Start the background sync using your existing logic
      fetchFinancialDataBackground();
    },
    [fetchFinancialDataBackground]
  );

  const fetchFinancialData = useCallback(async () => {
    if (!hasDateRange) {
      toast.error("Please select a date range first");
      return;
    }

    // Always clear existing data before sync to ensure clean slate
    console.log("Clearing existing data before sync...");
    try {
      await deleteFinancialDataForUser(userId, selectedInstance?.id);
      console.log("Data cleared successfully before sync");
    } catch (error) {
      console.error("Failed to clear existing data:", error);
      toast.error("Failed to clear existing data");
      return;
    }

    if (!netsuiteConnected) {
      toast.error("NetSuite connection required for data sync");
      return;
    }

    setMonthlyData({});
    setSavedToSupabase(false);
    setDataAlreadySaved(false);
    dataFingerprint.current = "";
    setFetchProgress(0);
    setSwitchToBackground(false);
    setFailedMonths([]);

    const months = generateMonthsInRange();
    startGlobalSync(months, selectedInstance?.id);
    pendingMonthsRef.current = new Set(months);
    completedMonthsRef.current.clear();
    setProcessingMonths(true);
    setLoading(true);
    setLoadingMessage("Syncing financial data...");

    const allMonthlyData: Record<string, any[]> = {};

    (async function immediateSync() {
      try {
        for (let i = 0; i < months.length; i++) {
          // Check if user wants to switch to background sync
          if (switchToBackground) {
            // Switch to background sync
            setProcessingMonths(false);
            setLoading(false);
            setLoadingMessage("");
            setCurrentMonth("");
            setFetchProgress(0);

            // Continue with background sync from current position
            const remainingMonths = months.slice(i);
            await continueInBackground(remainingMonths, allMonthlyData);
            return;
          }

          const monthYear = months[i];
          setGlobalCurrent(monthYear);
          const [month, year] = monthYear.split("-");
          const progress = Math.round(((i + 1) / months.length) * 100);

          setCurrentMonth(monthYear);
          setFetchProgress(progress);
          setLoadingMessage(`Syncing ${formatDateString(monthYear)}...`);

          const query = getFinancialQuery(month, year);

          try {
            const response = await fetchData({
              url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
              method: "POST",
              body: { q: query },
              instanceId: selectedInstance?.id,
            });

            const itemsOnly =
              response && response.data && response.data.items
                ? response.data.items
                : [];

            allMonthlyData[monthYear] = itemsOnly;

            setMonthlyData((prev) => ({
              ...prev,
              [monthYear]: itemsOnly,
            }));

            // Incremental save to Supabase per month
            if (incrementalSaveEnabled && itemsOnly) {
              try {
                const now = new Date();
                const inProgressLastUpdated = `Just now (${now.getDate()}${getDaySuffix(
                  now.getDate()
                )} ${getMonthName(
                  now.getMonth()
                )} ${now.getFullYear()} ${formatTime(now)})`;
                await storeInstanceData({ [monthYear]: itemsOnly });
                setSavedToSupabase(true);
                completedMonthsRef.current.add(monthYear);
                pendingMonthsRef.current.delete(monthYear);
                markGlobalCompleted(monthYear);
                setLastUpdated("In progress");
                setLastUpdatedFull(inProgressLastUpdated);
              } catch (saveErr) {
                console.error(
                  `🔍 SUPABASE STORAGE - Incremental save failed for ${monthYear}:`,
                  saveErr
                );
              }
            }
          } catch (err) {
            console.error(`Error fetching data for ${monthYear}:`, err);
            setFailedMonths((prev) =>
              Array.from(new Set([...prev, monthYear]))
            );
            pendingMonthsRef.current.delete(monthYear);
            markGlobalFailed(monthYear);
          }

          await new Promise((resolve) => setTimeout(resolve, 500));
        }

        setProcessingMonths(false);
        setCurrentMonth("");
        setLoadingMessage("Finalizing data storage...");

        // Finalize metadata (we saved incrementally already)
        if (Object.keys(allMonthlyData).length > 0) {
          const now = new Date();
          setLastUpdated("Just now");
          setLastUpdatedFull(
            `Just now (${now.getDate()}${getDaySuffix(
              now.getDate()
            )} ${getMonthName(
              now.getMonth()
            )} ${now.getFullYear()} ${formatTime(now)})`
          );
        }

        // Also sync Tables data
        console.log("Syncing Tables data...");
        try {
          const tablesResult = await syncAllTablesData(
            selectedInstance,
            fetchData
          );
          if (tablesResult.success) {
            console.log("Tables data synced successfully");
          } else {
            console.warn(
              "Tables sync completed with errors:",
              tablesResult.errors
            );
          }
        } catch (error) {
          console.error("Error syncing Tables data:", error);
        }

        setLoading(false);
        setLoadingMessage("");
        stopGlobalSync();
      } catch (error) {
        console.error("Data sync process encountered an error:", error);
        setProcessingMonths(false);
        setCurrentMonth("");
        setLoading(false);
        setLoadingMessage("");
      }
    })().catch((error) => {
      console.error("Unhandled error in sync worker:", error);
      setProcessingMonths(false);
      setCurrentMonth("");
      setLoading(false);
      setLoadingMessage("");
    });

    return Promise.resolve("Data sync process initiated");
  }, [
    startDate,
    endDate,
    fetchData,
    getFinancialQuery,
    hasDateRange,
    generateMonthsInRange,
    storeInstanceData,
    userCompanyName,
    dateRange,
    lastUpdatedFull,
    setLoading,
    setLoadingMessage,
    netsuiteConnected,
    selectedInstance,
    companyName,
    switchToBackground,
  ]);

  const formatDateString = (dateValue: string): string => {
    const [month, year] = dateValue.split("-");
    return `${month.charAt(0).toUpperCase() + month.slice(1)} ${year}`;
  };

  // Convert "january-2025" format to ISO date string (YYYY-MM-DD)
  // For start date: first day of month, for end date: last day of month
  const convertToISODate = (
    dateValue: string,
    isEndDate: boolean = false
  ): string => {
    const [month, year] = dateValue.split("-");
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
    const monthIndex = monthNames.indexOf(month.toLowerCase());
    if (isEndDate) {
      // Last day of the month
      const date = new Date(parseInt(year), monthIndex + 1, 0);
      return date.toISOString().split("T")[0];
    } else {
      // First day of the month
      const date = new Date(parseInt(year), monthIndex, 1);
      return date.toISOString().split("T")[0];
    }
  };

  const updateDateRange = () => {
    if (!hasDateRange) {
      setHasDateRange(true);
    }

    const formattedStartDate = formatDateString(startDate);
    const formattedEndDate = formatDateString(endDate);
    setDateRange(`${formattedStartDate} - ${formattedEndDate}`);

    // Update DateContext so BoardFinanceContext can use the correct date range
    const isoStartDate = convertToISODate(startDate, false);
    const isoEndDate = convertToISODate(endDate, true);
    setDateContextRange(isoStartDate, isoEndDate, "settings");

    setShouldFetch(true);

    const now = new Date();
    setLastUpdated("Just now");
    setLastUpdatedFull(
      `Just now (${now.getDate()}${getDaySuffix(now.getDate())} ${getMonthName(
        now.getMonth()
      )} ${now.getFullYear()} ${formatTime(now)})`
    );
  };

  const getDaySuffix = (day: number): string => {
    if (day > 3 && day < 21) return "th";
    switch (day % 10) {
      case 1:
        return "st";
      case 2:
        return "nd";
      case 3:
        return "rd";
      default:
        return "th";
    }
  };

  const getMonthName = (month: number): string => {
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    return months[month];
  };

  const formatTime = (date: Date): string => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? "pm" : "am";
    const formattedHours = hours % 12 || 12;
    const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
    return `${formattedHours}:${formattedMinutes}${ampm}`;
  };

  const handleUpdateClick = () => {
    setUpdateModalOpen(true);
  };

  const handleRemoveDateRange = () => {
    setDeleteModalOpen(true);
  };

  const confirmDeleteFinancialData = async () => {
    if (!selectedInstance?.id) {
      toast.error("No NetSuite instance selected");
      return;
    }

    try {
      setIsDeleting(true);

      // Delete instance-specific financial data
      await deleteFinancialDataForUser(userId, selectedInstance.id);

      setHasDateRange(false);
      setMonthlyData({});
      setSavedToSupabase(false);
      setDataAlreadySaved(false);
      dataFingerprint.current = "";

      setDeleteSuccessful(true);

      setTimeout(() => {
        setDeleteModalOpen(false);
        setDeleteSuccessful(false);
        setLastUpdated("Never");
        setLastUpdatedFull("Never");
        toast.success(
          `Financial data deleted successfully for ${selectedInstance.netsuite_company}`
        );
      }, 1500);
    } catch (error) {
      console.error("Error deleting financial data:", error);
      toast.error("Failed to delete financial data");
    } finally {
      setIsDeleting(false);
    }
  };

  const generateMonthOptions = () => {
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

    const options = [];

    for (let year = 2021; year <= currentYear; year++) {
      let monthLimit = 11;

      if (year === currentYear) {
        monthLimit = currentMonthIndex;
      }

      for (let month = 0; month <= monthLimit; month++) {
        options.push({
          value: `${months[month]}-${year}`,
          label: `${
            months[month].charAt(0).toUpperCase() + months[month].slice(1)
          } ${year}`,
        });
      }
    }

    return options;
  };

  const handleSyncDataClick = () => {
    if (!selectedInstance?.id) {
      toast.error("Please select a NetSuite instance first");
      return;
    }
    setSyncModalOpen(true);
  };

  const getRemainingMonths = useCallback(() => {
    const months = generateMonthsInRange();
    return months.filter((m) => !completedMonthsRef.current.has(m));
  }, [generateMonthsInRange]);

  const retryRemainingMonths = useCallback(async () => {
    if (!selectedInstance?.id) {
      toast.error("Please select a NetSuite instance first");
      return;
    }

    // Always clear existing data before retry to ensure clean slate
    console.log("Clearing existing data before retry...");
    try {
      await deleteFinancialDataForUser(userId, selectedInstance?.id);
      console.log("Data cleared successfully before retry");
    } catch (error) {
      console.error("Failed to clear existing data:", error);
      toast.error("Failed to clear existing data");
      return;
    }

    const remaining = getRemainingMonths();
    if (remaining.length === 0) {
      toast.info("All months are already synced");
      return;
    }
    setBackgroundSyncing(true);
    setBackgroundSyncProgress(0);
    setBackgroundSyncCurrentMonth("");
    startGlobalSync(remaining, selectedInstance?.id);
    const operationId = `retry-${Date.now()}`;
    try {
      for (let i = 0; i < remaining.length; i++) {
        const monthYear = remaining[i];
        const [month, year] = monthYear.split("-");
        const progress = Math.round(((i + 1) / remaining.length) * 100);
        setBackgroundSyncCurrentMonth(monthYear);
        setBackgroundSyncProgress(progress);
        setGlobalCurrent(monthYear);
        const query = getFinancialQuery(month, year);
        try {
          const response = await fetchData({
            url: `https://${selectedInstance?.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
            method: "POST",
            body: { q: query },
            instanceId: selectedInstance?.id,
            backgroundOperation: true,
            operationId: `${operationId}-${monthYear}`,
          });
          const itemsOnly =
            response && response.data && response.data.items
              ? response.data.items
              : [];
          setMonthlyData((prev) => ({ ...prev, [monthYear]: itemsOnly }));
          // Incremental save
          if (itemsOnly) {
            try {
              const now = new Date();
              const inProgressLastUpdated = `Just now (${now.getDate()}${getDaySuffix(
                now.getDate()
              )} ${getMonthName(
                now.getMonth()
              )} ${now.getFullYear()} ${formatTime(now)})`;
              await storeInstanceData({ [monthYear]: itemsOnly });
              setSavedToSupabase(true);
              completedMonthsRef.current.add(monthYear);
              pendingMonthsRef.current.delete(monthYear);
              setFailedMonths((prev) => prev.filter((m) => m !== monthYear));
              markGlobalCompleted(monthYear);
              setLastUpdated("In progress");
              setLastUpdatedFull(inProgressLastUpdated);
            } catch (saveErr) {
              console.error("Incremental save failed for", monthYear, saveErr);
            }
          }
          await new Promise((r) => setTimeout(r, 300));
        } catch (err) {
          console.error("Retry failed for", monthYear, err);
          setFailedMonths((prev) => Array.from(new Set([...prev, monthYear])));
          markGlobalFailed(monthYear);
        }
      }
      const now = new Date();
      setLastUpdated("Just now");
      setLastUpdatedFull(
        `Just now (${now.getDate()}${getDaySuffix(
          now.getDate()
        )} ${getMonthName(now.getMonth())} ${now.getFullYear()} ${formatTime(
          now
        )})`
      );
      toast.success("Retry completed");
    } finally {
      setBackgroundSyncing(false);
      setBackgroundSyncProgress(0);
      setBackgroundSyncCurrentMonth("");
      stopGlobalSync();
    }
  }, [
    fetchData,
    getFinancialQuery,
    selectedInstance,
    getRemainingMonths,
    startDate,
    endDate,
    userId,
  ]);

  const handleContinueUsingSite = () => {
    setSyncModalOpen(false);
    fetchFinancialDataBackground();
    toast.success(
      "🔄 Background sync started - you can continue using the site",
      {
        duration: 4000,
      }
    );
  };

  const handleImmediateSync = () => {
    setSyncModalOpen(false);
    setShouldFetch(true);
  };

  const cancelBackgroundSync = () => {
    if (syncAbortController.current) {
      syncAbortController.current.abort();
      setBackgroundSyncing(false);
      setBackgroundSyncProgress(0);
      setBackgroundSyncCurrentMonth("");
      toast.info("Background sync cancelled");
    }
  };

  const handleSyncInBackground = () => {
    setSwitchToBackground(true);
    // Immediately hide the loading overlay
    setProcessingMonths(false);
    setLoading(false);
    setLoadingMessage("");
    setCurrentMonth("");
    setFetchProgress(0);

    toast.success(
      "🔄 Switching to background sync - you can continue using the site",
      {
        duration: 4000,
      }
    );
  };

  const handleConnect = async () => {
    setConnectionLoading(true);

    try {
      const params = new URLSearchParams({
        returnTo: "/dashboard/settings",
      });
      window.location.href = `/api/auth/netsuite/authorize?${params.toString()}`;
    } catch (err) {
      toast.error("Failed to initiate NetSuite connection");
      setConnectionLoading(false);
    }
  };

  const handleDisconnect = async () => {
    setDisconnectModalOpen(true);
  };

  const confirmDisconnect = async () => {
    setDisconnectModalOpen(false);
    setDisconnectLoading(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user || !selectedInstance) return;

      const { error } = await supabase
        .from("user_netsuite_tokens")
        .delete()
        .eq("id", selectedInstance.id);

      if (!error) {
        window.location.reload();
        toast.success("NetSuite instance disconnected successfully");
      } else {
        toast.error("Failed to disconnect NetSuite instance");
      }
    } catch (err) {
      toast.error("Failed to disconnect NetSuite instance");
    } finally {
      setDisconnectLoading(false);
    }
  };

  // Update connection status based on selected instance
  useEffect(() => {
    const isConnected =
      selectedInstance && selectedInstance.id !== "demo-instance";
    setNetsuiteConnected(!!isConnected);
  }, [selectedInstance]);

  useEffect(() => {
    if (hasInitializedData.current) {
      setInitialLoading(false);
      return;
    }

    const fetchUser = async () => {
      setInitialLoading(true);
      setLoading(true);
      // setLoadingMessage("Initializing workspace...");

      const supabase = createClient();
      const { data } = await supabase.auth.getSession();

      if (data.session) {
        setUserId(data.session.user.id);

        try {
          const profileResponse = await fetch("/api/profile");
          const profileData = await profileResponse.json();

          if (profileResponse.ok && profileData.user) {
            const profileCompanyName = profileData.user.company_name;
            if (profileCompanyName) {
              setUserCompanyName(profileCompanyName);
            } else if (
              profileData.user.first_name &&
              profileData.user.last_name
            ) {
              setUserCompanyName(
                `${profileData.user.first_name} ${profileData.user.last_name}'s Company`
              );
            } else {
              setUserCompanyName("Your Company");
            }
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
          setUserCompanyName("Your Company");
        }

        // Only fetch financial data if an instance is selected
        if (selectedInstance?.id) {
          try {
            const response = await fetch(
              `/api/financial-data?userId=${data.session.user.id}&instanceId=${selectedInstance.id}`
            );
            const financialData = await response.json();

            if (financialData && financialData.data) {
              if (
                financialData.data.start_date &&
                financialData.data.end_date
              ) {
                setStartDate(financialData.data.start_date);
                setEndDate(financialData.data.end_date);

                const formattedStartDate = formatDateString(
                  financialData.data.start_date
                );
                const formattedEndDate = formatDateString(
                  financialData.data.end_date
                );
                setDateRange(`${formattedStartDate} - ${formattedEndDate}`);

                // Update DateContext with dates from API
                const isoStartDate = convertToISODate(
                  financialData.data.start_date,
                  false
                );
                const isoEndDate = convertToISODate(
                  financialData.data.end_date,
                  true
                );
                setDateContextRange(isoStartDate, isoEndDate, "settings-api");

                setHasDateRange(true);

                if (financialData.data.last_updated) {
                  setLastUpdated(financialData.data.last_updated);
                  setLastUpdatedFull(financialData.data.last_updated);
                }
              } else {
                setHasDateRange(false);
              }
            } else {
              setHasDateRange(false);
            }
          } catch (error) {
            console.error("Error fetching financial data:", error);
            setHasDateRange(false);
          }
        } else {
          setHasDateRange(false);
        }
      } else {
        setHasDateRange(false);
      }

      setInitialLoading(false);
      setLoading(false);
      setLoadingMessage("");
      hasInitializedData.current = true;
    };

    fetchUser();
  }, [selectedInstance]);

  // Reset state when selected instance changes
  useEffect(() => {
    if (selectedInstance?.id) {
      // Reset state when switching instances
      setMonthlyData({});
      setSavedToSupabase(false);
      setDataAlreadySaved(false);
      dataFingerprint.current = "";
      setProcessingMonths(false);
      setBackgroundSyncing(false);
      setCurrentMonth("");
      setFetchProgress(0);
      setBackgroundSyncProgress(0);
      setBackgroundSyncCurrentMonth("");
      setSwitchToBackground(false);

      // Reset date range to defaults for new instance
      const defaultStart = generateDefaultStartDate();
      const defaultEnd = generateDefaultEndDate();
      setStartDate(defaultStart);
      setEndDate(defaultEnd);
      setDateRange(
        `January 2021 - ${new Date().toLocaleString("default", {
          month: "long",
        })} ${currentYear}`
      );
      // Update DateContext with default dates
      const isoStartDate = convertToISODate(defaultStart, false);
      const isoEndDate = convertToISODate(defaultEnd, true);
      setDateContextRange(isoStartDate, isoEndDate, "settings-default");
      setHasDateRange(false);
      setLastUpdated("Never");
      setLastUpdatedFull("Never");

      // Fetch instance-specific data
      const fetchInstanceData = async () => {
        try {
          const response = await fetch(
            `/api/financial-data?userId=${userId}&instanceId=${selectedInstance.id}`
          );
          const financialData = await response.json();

          if (financialData && financialData.data) {
            if (financialData.data.start_date && financialData.data.end_date) {
              setStartDate(financialData.data.start_date);
              setEndDate(financialData.data.end_date);

              const formattedStartDate = formatDateString(
                financialData.data.start_date
              );
              const formattedEndDate = formatDateString(
                financialData.data.end_date
              );
              setDateRange(`${formattedStartDate} - ${formattedEndDate}`);

              // Update DateContext with dates from API
              const isoStartDate = convertToISODate(
                financialData.data.start_date,
                false
              );
              const isoEndDate = convertToISODate(
                financialData.data.end_date,
                true
              );
              setDateContextRange(
                isoStartDate,
                isoEndDate,
                "settings-api-instance"
              );

              setHasDateRange(true);

              if (financialData.data.last_updated) {
                setLastUpdated(financialData.data.last_updated);
                setLastUpdatedFull(financialData.data.last_updated);
              }
            } else {
              setHasDateRange(false);
            }
          } else {
            setHasDateRange(false);
          }
        } catch (error) {
          console.error(
            "Error fetching instance-specific financial data:",
            error
          );
          setHasDateRange(false);
        }
      };

      if (userId) {
        fetchInstanceData();
      }
    } else {
      // Reset everything when no instance is selected
      setHasDateRange(false);
      setMonthlyData({});
      setSavedToSupabase(false);
      setDataAlreadySaved(false);
      dataFingerprint.current = "";
    }
  }, [selectedInstance?.id, userId]);

  useEffect(() => {
    if (shouldFetch) {
      fetchFinancialData().catch((error) => {
        console.error("Error initiating data sync:", error);
      });
      setShouldFetch(false);
    }
  }, [shouldFetch, fetchFinancialData]);

  // if (initialLoading) {
  //   return <LoadingOverlay message="Initializing your workspace..." />;
  // }

  if (processingMonths) {
    return (
      <LoadingOverlay
        message="Synchronizing financial data"
        progress={fetchProgress}
        currentMonth={currentMonth ? formatDateString(currentMonth) : undefined}
        onSyncInBackground={handleSyncInBackground}
      />
    );
  }

  return (
    <div className="min-h-screen bg-muted">
      <div className="max-w-6xl mx-auto p-3 sm:p-4 md:p-6 space-y-4 sm:space-y-6">
        {/* Main Content Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
          {/* Data Configuration Panel */}
          <div className="xl:col-span-2">
            <div className="bg-white border border-border rounded-lg shadow-sm">
              <div className="px-4 sm:px-6 py-4 border-b border-border">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-[#0074C7]/10 rounded-lg">
                      <Database className="w-5 h-5 text-[#0074C7]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-lg font-semibold text-foreground">
                          Data Configuration
                        </h2>
                        <FeedbackButton
                          feedbackType="component"
                          targetId="netsuite-integration-feature"
                          targetName="netsuite data configuration feature"
                          variant="outline"
                          size="sm"
                          iconOnly
                        />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Manage reporting periods and data synchronization
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-6 space-y-4 sm:space-y-6">
                {/* Instance Selection Warning */}
                {!selectedInstance?.id && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                    <div className="flex items-start">
                      <AlertCircle className="w-5 h-5 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-amber-900">
                          NetSuite Instance Required
                        </p>
                        <p className="text-sm text-amber-800 mt-1">
                          Please select a NetSuite instance from the navbar to
                          configure data settings for that specific instance.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Reporting Period Section */}
                <div className="border border-border rounded-lg p-4 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-3">
                    <div className="flex items-center space-x-3">
                      <Calendar className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                      <h3 className="font-semibold text-foreground">
                        Reporting Period
                      </h3>
                    </div>
                    {hasDateRange && selectedInstance?.id && (
                      <div className="flex items-center gap-2 px-3 py-1 bg-[#0074C7]/10 text-[#0074C7] rounded-full border border-[#0074C7]/20 self-start sm:self-center">
                        <div className="w-2 h-2 bg-[#0074C7] rounded-full"></div>
                        <span className="text-sm font-medium">
                          Active Period
                        </span>
                      </div>
                    )}
                  </div>

                  {!selectedInstance?.id ? (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center mx-auto mb-3">
                        <Building2 className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <h4 className="font-semibold text-foreground mb-2">
                        No NetSuite Instance Selected
                      </h4>
                      <p className="text-muted-foreground mb-4 px-4">
                        Please select a NetSuite instance from the navbar to
                        configure reporting periods for that specific instance.
                      </p>
                    </div>
                  ) : hasDateRange ? (
                    <div className="space-y-4">
                      <div className="bg-muted border border-border rounded-lg p-4">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">
                              {dateRange}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1 flex items-center">
                              <BarChart3 className="w-4 h-4 mr-1.5 text-muted-foreground flex-shrink-0" />
                              {generateMonthsInRange().length} months of
                              financial data configured
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Instance:{" "}
                              {selectedInstance?.netsuite_company ||
                                "Not selected"}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Instance-specific data •{" "}
                              {selectedInstance.netsuite_company}
                            </p>
                          </div>
                          <div className="px-3 py-1 bg-[#0074C7]/10 text-[#0074C7] rounded-full text-sm font-medium self-start sm:self-center">
                            Active
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                        <Button
                          variant="outline"
                          onClick={() => setUpdateModalOpen(true)}
                          disabled={!selectedInstance?.id}
                          className="flex-1 h-10 border-border text-foreground hover:bg-muted disabled:opacity-50"
                        >
                          <Edit3 className="w-4 h-4 mr-2" />
                          Modify Period
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setDeleteModalOpen(true)}
                          disabled={!selectedInstance?.id}
                          className="flex-1 h-10 border-border text-foreground hover:bg-muted disabled:opacity-50"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Reset Data
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center mx-auto mb-3">
                        <Target className="w-6 h-6 text-muted-foreground" />
                      </div>
                      <h4 className="font-semibold text-foreground mb-2">
                        No reporting period configured
                      </h4>
                      <p className="text-muted-foreground mb-4 px-4">
                        Set up your financial data synchronization period for{" "}
                        {selectedInstance.netsuite_company}
                      </p>
                      <Button
                        onClick={() => setUpdateModalOpen(true)}
                        disabled={!selectedInstance?.id}
                        className="w-full sm:w-auto bg-[#0074C7] hover:bg-[#081D40] text-white h-10 px-6 disabled:opacity-50"
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Configure Period
                      </Button>
                    </div>
                  )}
                </div>

                {/* Data Synchronization Section */}
                {hasDateRange && (
                  <div className="border border-border rounded-lg p-4 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-3">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-[#0074C7]/10 rounded-lg">
                          <Database className="w-5 h-5 text-[#0074C7]" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">
                            Data Synchronization
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            Sync financial data from NetSuite
                          </p>
                        </div>
                      </div>
                      <Button
                        onClick={handleSyncDataClick}
                        disabled={
                          !netsuiteConnected ||
                          !selectedInstance?.id ||
                          processingMonths ||
                          isStoring ||
                          backgroundSyncing
                        }
                        className="w-full sm:w-auto bg-[#0074C7] hover:bg-[#081D40] text-white h-10 px-6 disabled:opacity-50"
                      >
                        {processingMonths || isStoring ? (
                          <>
                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            Syncing...
                          </>
                        ) : backgroundSyncing ? (
                          <>
                            <Monitor className="w-4 h-4 mr-2" />
                            Background Sync Active
                          </>
                        ) : (
                          <>
                            <Database className="w-4 h-4 mr-2" />
                            Sync Data
                          </>
                        )}
                      </Button>
                    </div>
                    {failedMonths.length > 0 && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mt-4">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                          <div className="flex items-start">
                            <AlertCircle className="w-5 h-5 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
                            <div className="min-w-0">
                              <p className="font-medium text-amber-900">
                                Some periods failed to sync
                              </p>
                              <p className="text-sm text-amber-800 mt-1">
                                Failed: {failedMonths.length} • Remaining:{" "}
                                {getRemainingMonths().length}
                              </p>
                            </div>
                          </div>
                          <Button
                            onClick={retryRemainingMonths}
                            variant="outline"
                            className="border-amber-300 text-amber-800 hover:bg-amber-50 self-start sm:self-center"
                          >
                            Retry Remaining
                          </Button>
                        </div>
                      </div>
                    )}

                    {!netsuiteConnected && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <div className="flex items-start">
                          <AlertCircle className="w-5 h-5 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
                          <div className="min-w-0">
                            <p className="font-medium text-amber-900">
                              NetSuite Connection Required
                            </p>
                            <p className="text-sm text-amber-800 mt-1">
                              Connect your NetSuite account to enable data
                              synchronization.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Status Sidebar */}
          <div className="space-y-4 sm:space-y-6">
            {/* System Status */}
            <div className="bg-white border border-border rounded-lg shadow-sm">
              <div className="px-4 py-3 border-b border-border">
                <div className="flex items-center space-x-2">
                  <BarChart3 className="w-4 h-4 text-muted-foreground" />
                  <h3 className="font-semibold text-foreground">
                    System Status
                  </h3>
                </div>
              </div>
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">
                    Data Source
                  </span>
                  <span className="px-2 py-1 bg-secondary text-foreground rounded text-sm font-medium">
                    NetSuite
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-foreground">
                    Connection
                  </span>
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        netsuiteConnected
                          ? "bg-[#0074C7]"
                          : "bg-red-50 dark:bg-red-900/200"
                      }`}
                    ></div>
                    <span
                      className={`px-2 py-1 rounded text-sm font-medium ${
                        netsuiteConnected
                          ? "text-[#0074C7] bg-[#0074C7]/10"
                          : "text-red-800 bg-red-100"
                      }`}
                    >
                      {netsuiteConnected ? "Connected" : "Disconnected"}
                    </span>
                  </div>
                </div>
                {selectedInstance?.id && (
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">
                      Instance
                    </span>
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:text-blue-300 dark:bg-blue-900/20 rounded text-sm font-medium truncate max-w-24">
                      {selectedInstance.netsuite_company}
                    </span>
                  </div>
                )}
                {backgroundSyncing && (
                  <div className="pt-3 border-t border-border">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-foreground">
                        Background Sync
                      </span>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-[#0074C7] rounded-full animate-pulse"></div>
                        <span className="px-2 py-1 text-[#0074C7] bg-[#0074C7]/10 rounded text-sm font-medium">
                          Active
                        </span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Progress
                        value={backgroundSyncProgress}
                        className="h-2"
                      />
                      <div className="flex items-center justify-between text-sm text-muted-foreground">
                        <span>{backgroundSyncProgress}% complete</span>
                        {backgroundSyncCurrentMonth && (
                          <span className="text-[#0074C7] truncate max-w-20">
                            {formatDateString(backgroundSyncCurrentMonth)}
                          </span>
                        )}
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={cancelBackgroundSync}
                      className="w-full mt-3 h-8 text-sm border-border text-foreground hover:bg-muted"
                    >
                      Cancel Sync
                    </Button>
                  </div>
                )}
                {hasDateRange && selectedInstance?.id && (
                  <div className="pt-3 border-t border-border">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">
                        Period Length
                      </span>
                      <span className="px-2 py-1 bg-secondary text-foreground rounded text-sm font-medium">
                        {generateMonthsInRange().length} months
                      </span>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-sm font-medium text-foreground">
                        Instance
                      </span>
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 dark:text-blue-300 dark:bg-blue-900/20 rounded text-sm font-medium truncate max-w-24">
                        {selectedInstance.netsuite_company}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* NetSuite Connection Controls */}
            <div className="bg-white border border-border rounded-lg shadow-sm">
              <div className="px-4 py-3 border-b border-border">
                <div className="flex items-center space-x-2">
                  <Database className="w-4 h-4 text-muted-foreground" />
                  <h3 className="font-semibold text-foreground">Connection</h3>
                </div>
              </div>
              <div className="p-4">
                {selectedInstance ? (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                    <Button
                      onClick={handleConnect}
                      variant="outline"
                      disabled={connectionLoading}
                      className="flex-1 border-border text-foreground hover:bg-muted"
                    >
                      {connectionLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Reconnecting...
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-4 h-4 mr-2" />
                          Reconnect
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={handleDisconnect}
                      variant="outline"
                      disabled={disconnectLoading}
                      className="flex-1 border-red-300 text-red-700 hover:bg-red-50 dark:bg-red-900/20"
                    >
                      {disconnectLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Disconnecting...
                        </>
                      ) : (
                        <>
                          <Unlink className="w-4 h-4 mr-2" />
                          Disconnect
                        </>
                      )}
                    </Button>
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center mx-auto mb-4">
                      <Database className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">
                      Connect to NetSuite
                    </h3>
                    <p className="text-muted-foreground mb-6 px-4">
                      Connect your NetSuite account to enable financial data
                      synchronization and reporting
                    </p>
                    <Button
                      onClick={handleConnect}
                      disabled={connectionLoading}
                      className="w-full sm:w-auto bg-[#0074C7] hover:bg-[#081D40] text-white px-6"
                    >
                      {connectionLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Connecting...
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 mr-2" />
                          Connect NetSuite
                        </>
                      )}
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Sync History */}
            <div className="bg-white border border-border rounded-lg shadow-sm">
              <div className="px-4 py-3 border-b border-border">
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <h3 className="font-semibold text-foreground">Last Sync</h3>
                </div>
              </div>
              <div className="p-4">
                {selectedInstance?.id ? (
                  <>
                    <p className="text-sm text-foreground mb-3 break-words">
                      {lastUpdatedFull}
                    </p>
                    {savedToSupabase && (
                      <div className="bg-[#0074C7]/10 border border-[#0074C7]/20 rounded-lg p-3">
                        <div className="flex items-center">
                          <CheckCircle className="w-4 h-4 text-[#0074C7] mr-2 flex-shrink-0" />
                          <span className="text-sm font-medium text-[#0074C7]">
                            Data synchronized successfully
                          </span>
                        </div>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground mt-2 truncate">
                      Instance: {selectedInstance.netsuite_company}
                    </p>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <p className="text-sm text-muted-foreground">
                      Select an instance to view sync history
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Error Display */}
            {(error || storageError) && (
              <div className="bg-white border border-red-200 dark:border-red-800 rounded-lg shadow-sm">
                <div className="px-4 py-3 border-b border-red-200 dark:border-red-800">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                    <h3 className="font-semibold text-red-900">System Alert</h3>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-sm text-red-800 break-words">
                    {error || storageError}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Budget Analysis */}
        {/* <div className="bg-white border border-border rounded-lg shadow-sm">
          <div className="px-4 sm:px-6 py-4 border-b border-border">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-green-100 rounded-lg">
                  <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-semibold text-foreground">
                      Budget Analysis
                    </h2>
                    <FeedbackButton
                      feedbackType="component"
                      targetId="netsuite-integration-feature"
                      targetName="netsuite budget analysis feature"
                      variant="outline"
                      size="sm"
                      iconOnly
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Comprehensive budget planning and analysis dashboard
                  </p>
                </div>
              </div>
              <div
                className={`px-3 py-1 rounded-full text-sm font-medium self-start sm:self-center ${
                  netsuiteConnected
                    ? "bg-green-100 text-green-700 border border-green-200 dark:border-green-800"
                    : "bg-secondary text-muted-foreground border border-border"
                }`}
              >
                {netsuiteConnected ? "Available" : "Requires Connection"}
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {netsuiteConnected ? (
              <div className="space-y-4">
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4">
                  <div className="flex items-center">
                    <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400 mr-3 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-green-800 dark:text-green-300">
                        Budget Analysis Available
                      </p>
                      <p className="text-sm text-green-600 dark:text-green-400 mt-1">
                        Analyze your NetSuite budget data with advanced
                        filtering and visualization
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-muted border border-border rounded-lg p-4">
                    <h4 className="font-medium text-foreground mb-2">
                      Features
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Department & class breakdown</li>
                      <li>• Monthly timeline analysis</li>
                      <li>• Advanced filtering capabilities</li>
                      <li>• Export to CSV</li>
                      <li>• Interactive charts & metrics</li>
                    </ul>
                  </div>

                  <div className="bg-muted border border-border rounded-lg p-4">
                    <h4 className="font-medium text-foreground mb-2">
                      Analysis Views
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Budget by department</li>
                      <li>• Class-based analysis</li>
                      <li>• Location comparisons</li>
                      <li>• Monthly trends</li>
                      <li>• Detailed record view</li>
                    </ul>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-4 border-t border-border">
                  <Link href="/dashboard/budget" className="flex-1">
                    <Button className="w-full bg-green-600 hover:bg-green-700 text-white">
                      <Target className="w-4 h-4 mr-2" />
                      Open Budget Analysis
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center mx-auto mb-4">
                  <DollarSign className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">
                  NetSuite Connection Required
                </h3>
                <p className="text-muted-foreground mb-4 px-4">
                  Connect your NetSuite account above to access budget analysis
                </p>
                <p className="text-sm text-muted-foreground">
                  Analyze your budget data across departments, classes, and time
                  periods
                </p>
              </div>
            )}
          </div>
        </div> */}

        {/* NetSuite Query Tool */}
        <div className="bg-white border border-border rounded-lg shadow-sm">
          <div className="px-4 sm:px-6 py-4 border-b border-border">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-[#0074C7]/10 rounded-lg">
                  <Database className="w-5 h-5 text-[#0074C7]" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-semibold text-foreground">
                      NetSuite Query Tool
                    </h2>
                    <FeedbackButton
                      feedbackType="component"
                      targetId="netsuite-query-feature"
                      targetName="netsuite query tool feature"
                      variant="outline"
                      size="sm"
                      iconOnly
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Execute custom SuiteQL queries directly against your
                    NetSuite data
                  </p>
                </div>
              </div>
              <div
                className={`px-3 py-1 rounded-full text-sm font-medium self-start sm:self-center ${
                  netsuiteConnected
                    ? "bg-[#0074C7]/10 text-[#0074C7] border border-[#0074C7]/20"
                    : "bg-secondary text-muted-foreground border border-border"
                }`}
              >
                {netsuiteConnected ? "Available" : "Requires Connection"}
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6">
            {netsuiteConnected ? (
              <div className="space-y-4">
                <div className="bg-[#0074C7]/10 border border-[#0074C7]/20 rounded-lg p-4">
                  <div className="flex items-center">
                    <Database className="w-5 h-5 text-[#0074C7] mr-3 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-[#081D40]">
                        Query Tool Available
                      </p>
                      <p className="text-sm text-[#0074C7] mt-1">
                        Execute custom SuiteQL queries with real-time results
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-muted border border-border rounded-lg p-4">
                    <h4 className="font-medium text-foreground mb-2">
                      Features
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Execute custom SuiteQL queries</li>
                      <li>• Real-time results with execution time</li>
                      <li>• Sample queries for quick testing</li>
                      <li>• Export results as JSON</li>
                      <li>• Query history and favorites</li>
                    </ul>
                  </div>

                  <div className="bg-muted border border-border rounded-lg p-4">
                    <h4 className="font-medium text-foreground mb-2">
                      Use Cases
                    </h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• Custom financial analysis</li>
                      <li>• Data exploration and discovery</li>
                      <li>• Account and transaction queries</li>
                      <li>• Customer and vendor analysis</li>
                      <li>• Performance testing queries</li>
                    </ul>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-4 border-t border-border">
                  <Link href="/dashboard/netsuite/query" className="flex-1">
                    <Button className="w-full bg-[#0074C7] hover:bg-[#081D40] text-white">
                      <Database className="w-4 h-4 mr-2" />
                      Open Query Tool
                    </Button>
                  </Link>
                  <Link href="/dashboard/netsuite/debug" className="flex-1">
                    <Button
                      variant="outline"
                      className="w-full border-border text-foreground hover:bg-muted"
                    >
                      <Settings className="w-4 h-4 mr-2" />
                      Debug Connection
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-secondary rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Database className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="font-semibold text-foreground mb-2">
                  NetSuite Connection Required
                </h3>
                <p className="text-muted-foreground mb-4 px-4">
                  Connect your NetSuite account above to access the query tool
                </p>
                <p className="text-sm text-muted-foreground">
                  The query tool allows you to execute custom SuiteQL queries
                  directly against your NetSuite data
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Professional Modals */}
      <Dialog open={updateModalOpen} onOpenChange={setUpdateModalOpen}>
        <DialogContent className="sm:max-w-lg bg-white border border-border mx-4">
          <div className="px-4 sm:px-6 py-4 border-b border-border -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 mb-6">
            <DialogTitle className="text-lg font-medium text-foreground flex items-center">
              <Calendar className="w-5 h-5 mr-3 text-muted-foreground flex-shrink-0" />
              <span className="break-words">Configure Reporting Period</span>
            </DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Set up your financial data synchronization period
            </p>
          </div>

          <div className="space-y-6">
            <div className="bg-muted border border-border rounded-lg p-4">
              <div className="text-center">
                <h3 className="font-medium text-foreground break-words">
                  {companyName}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Last updated: {lastUpdated}
                </p>
              </div>
            </div>

            <div className="border border-border rounded-lg p-4 sm:p-6">
              <h4 className="font-medium text-foreground mb-4 text-center">
                Select Reporting Period
              </h4>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
                <div className="text-center space-y-2 w-full sm:w-auto">
                  <label className="block text-sm font-medium text-foreground">
                    Start Period
                  </label>
                  <Select
                    value={startDate}
                    onValueChange={(value) => {
                      setStartDate(value);
                      // Update DateContext when start date changes
                      const isoStartDate = convertToISODate(value, false);
                      const isoEndDate = convertToISODate(endDate, true);
                      setDateContextRange(isoStartDate, isoEndDate, "settings");
                    }}
                  >
                    <SelectTrigger className="w-full sm:w-40 h-10 bg-white border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 bg-white">
                      {generateMonthOptions().map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center pt-6">
                  <ArrowRight className="w-4 h-4 text-muted-foreground" />
                </div>

                <div className="text-center space-y-2 w-full sm:w-auto">
                  <label className="block text-sm font-medium text-foreground">
                    End Period
                  </label>
                  <Select
                    value={endDate}
                    onValueChange={(value) => {
                      setEndDate(value);
                      // Update DateContext when end date changes
                      const isoStartDate = convertToISODate(startDate, false);
                      const isoEndDate = convertToISODate(value, true);
                      setDateContextRange(isoStartDate, isoEndDate, "settings");
                    }}
                  >
                    <SelectTrigger className="w-full sm:w-40 h-10 bg-white border-border">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-60 bg-white">
                      {generateMonthOptions().map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-4 bg-[#0074C7]/10 border border-[#0074C7]/20 rounded-lg p-3">
                <div className="flex items-center justify-center text-sm text-[#0074C7] text-center">
                  <DollarSign className="w-4 h-4 mr-2 flex-shrink-0" />
                  <span>Recommended: Less than 5 years • Maximum: 8 years</span>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-border">
            <Button
              variant="outline"
              onClick={() => setUpdateModalOpen(false)}
              className="w-full sm:flex-1 h-10 border-border text-foreground hover:bg-muted"
            >
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!selectedInstance?.id) {
                  toast.error("Please select a NetSuite instance first");
                  return;
                }
                updateDateRange();
                setUpdateModalOpen(false);
                setShouldFetch(true);
              }}
              className="w-full sm:flex-1 h-10 bg-[#0074C7] hover:bg-[#081D40] text-white"
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Configure & Sync
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent className="sm:max-w-md bg-white border border-border mx-4">
          {!deleteSuccessful ? (
            <>
              <div className="px-4 sm:px-6 py-4 border-b border-border -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 mb-6">
                <DialogTitle className="text-lg font-medium text-foreground flex items-center">
                  <AlertCircle className="w-5 h-5 mr-3 text-red-600 dark:text-red-400 flex-shrink-0" />
                  <span className="break-words">Reset Financial Data</span>
                </DialogTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  This action will permanently delete your data
                </p>
              </div>

              <div className="space-y-4">
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                  <h4 className="font-medium text-red-900 mb-2">
                    Data to be deleted:
                  </h4>
                  <p className="text-lg font-semibold text-red-800 break-words">
                    {dateRange}
                  </p>
                  <p className="text-sm text-red-700 mt-1">
                    {generateMonthsInRange().length} months of financial data
                  </p>
                  <p className="text-sm text-red-600 dark:text-red-400 mt-2 font-medium break-words">
                    Instance:{" "}
                    {selectedInstance?.netsuite_company || "Not selected"}
                  </p>
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <AlertCircle className="w-5 h-5 text-amber-600 mr-3 mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-medium text-amber-800">
                        Warning: This action cannot be undone
                      </p>
                      <p className="text-sm text-amber-700 mt-1">
                        All synchronized financial data for this period will be
                        permanently removed.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-border">
                {isDeleting ? (
                  <div className="flex items-center justify-center w-full py-3">
                    <Loader2 className="w-5 h-5 mr-2 animate-spin text-red-600 dark:text-red-400" />
                    <span className="text-red-600 dark:text-red-400 font-medium">
                      Deleting financial data...
                    </span>
                  </div>
                ) : (
                  <>
                    <Button
                      variant="outline"
                      onClick={() => setDeleteModalOpen(false)}
                      className="w-full sm:flex-1 h-10 border-border text-foreground hover:bg-muted"
                    >
                      Keep Data
                    </Button>
                    <Button
                      onClick={confirmDeleteFinancialData}
                      className="w-full sm:flex-1 h-10 bg-red-600 hover:bg-red-700 text-white"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete All Data
                    </Button>
                  </>
                )}
              </DialogFooter>
            </>
          ) : (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-lg font-medium mb-2 text-foreground">
                Successfully Deleted
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Your financial data has been permanently removed.
              </p>
              <Button
                onClick={() => setDeleteModalOpen(false)}
                className="w-full h-10 bg-[#0074C7] hover:bg-[#081D40] text-white"
              >
                Return to Dashboard
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={syncModalOpen} onOpenChange={setSyncModalOpen}>
        <DialogContent className="sm:max-w-lg bg-white border border-border mx-4">
          <div className="px-4 sm:px-6 py-4 border-b border-border -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 mb-6">
            <DialogTitle className="text-lg font-medium text-foreground flex items-center">
              <Database className="w-5 h-5 mr-3 text-muted-foreground flex-shrink-0" />
              <span className="break-words">Sync Financial Data</span>
            </DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">
              Choose how you want to sync your financial data
            </p>
          </div>

          <div className="space-y-6">
            <div className="bg-muted border border-border rounded-lg p-4">
              <div className="text-center">
                <h3 className="font-medium text-foreground break-words">
                  {companyName}
                </h3>
                <p className="text-sm text-muted-foreground mt-1">
                  {dateRange} • {generateMonthsInRange().length} months
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Last updated: {lastUpdated}
                </p>
                <p className="text-xs text-muted-foreground mt-1 break-words">
                  Instance:{" "}
                  {selectedInstance?.netsuite_company || "Not selected"}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="border border-border rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <PlayCircle className="w-5 h-5 text-[#0074C7] mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-foreground">Sync Now</h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      Full-screen sync with progress tracking. You'll wait until
                      completion.
                    </p>
                    <Button
                      onClick={handleImmediateSync}
                      className="mt-3 w-full sm:w-auto bg-[#0074C7] hover:bg-[#081D40] text-white h-9 px-4"
                    >
                      Start Immediate Sync
                    </Button>
                  </div>
                </div>
              </div>

              <div className="border border-border rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <Monitor className="w-5 h-5 text-[#0074C7] mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-foreground">
                      Continue Using Site
                    </h4>
                    <p className="text-sm text-muted-foreground mt-1">
                      Sync data in the background while you continue working.
                      Progress shown in sidebar.
                    </p>
                    <Button
                      onClick={handleContinueUsingSite}
                      variant="outline"
                      className="mt-3 w-full sm:w-auto border-[#0074C7]/30 text-[#0074C7] hover:bg-[#0074C7]/10 h-9 px-4"
                    >
                      Continue & Sync in Background
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="flex gap-3 pt-6 border-t border-border">
            <Button
              variant="outline"
              onClick={() => setSyncModalOpen(false)}
              className="w-full h-10 border-border text-foreground hover:bg-muted"
            >
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Disconnect Modal */}
      <Dialog open={disconnectModalOpen} onOpenChange={setDisconnectModalOpen}>
        <DialogContent className="bg-white mx-4">
          <div className="px-4 sm:px-6 py-4 border-b border-border -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 mb-6">
            <DialogTitle className="text-lg font-medium text-foreground flex items-center">
              <AlertCircle className="w-5 h-5 mr-3 text-red-600 dark:text-red-400 flex-shrink-0" />
              <span className="break-words">Disconnect NetSuite Instance</span>
            </DialogTitle>
            <p className="text-sm text-muted-foreground mt-1">
              This will remove your NetSuite connection and prevent data
              synchronization
            </p>
          </div>
          <div className="space-y-4">
            <p className="text-sm text-foreground break-words">
              Are you sure you want to disconnect from{" "}
              <strong>{selectedInstance?.netsuite_company}</strong>? This will
              prevent data synchronization for this specific instance.
            </p>
          </div>
          <DialogFooter className="flex flex-col sm:flex-row gap-3 pt-6 border-t border-border">
            <Button
              variant="outline"
              onClick={() => setDisconnectModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDisconnect}
              className="w-full sm:w-auto"
            >
              Disconnect
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
