import { useState, useEffect, useCallback } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { Settings, Plus, HelpCircle, ChevronDown } from "lucide-react";
import { defaultReportData } from "@/app/finance-report/constants/reportTemplate";
import FiscalRangePicker from "./FiscalRangePicker";
import RangeTypeDropdown from "./RangeTypeDropdown";
import { type ViewMode } from "../DatePicker";
import { Permissions } from "../../types/permissions";
import { useFinanceData } from "../../contexts/FinanceDataContext";

interface SelectedPeriod {
  viewMode: ViewMode;
  month: string;
  year: string;
  endMonth: string;
  activeQuarter: 1 | 2 | 3 | 4;
}

interface ReportTitleSectionProps {
  permissions: Permissions | null;
  loggedIn?: boolean;
  reportData: typeof defaultReportData;
  onContentChange: (
    field: keyof typeof defaultReportData,
    value: string
  ) => void;
  selectedPeriod: SelectedPeriod;
  onPeriodChange: (period: Partial<SelectedPeriod>) => void;
  preloadedFinancialData?: { [key: string]: any[] } | null;
  dateRange?: {
    startDate: string | null;
    endDate: string | null;
  };
}

export default function ReportTitleSection({
  permissions,
  loggedIn = true,
  reportData,
  onContentChange,
  selectedPeriod,
  onPeriodChange,
  preloadedFinancialData = null,
  dateRange = { startDate: null, endDate: null },
}: ReportTitleSectionProps) {
  // Local state for date picker visibility
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // State for reporting settings drawer
  const [isReportingSettingsOpen, setIsReportingSettingsOpen] = useState(false);
  const [availableYears, setAvailableYears] = useState<number[]>([]);

  // Get filter data from context
  const { filters, isFilterActive } = useFinanceData();

  // State for reporting settings
  const [reportingSettings, setReportingSettings] = useState({
    reportName: reportData.title,
    subtitle: reportData.subtitle,
    period: {
      month: selectedPeriod.month,
      year: selectedPeriod.year,
      viewMode: selectedPeriod.viewMode || "monthly",
      activeQuarter: selectedPeriod.activeQuarter || 1,
    },
    allowComments: false,
    includeDisclaimer: false,
  });

  // Temporary state for pending reporting changes (before applying)
  const [pendingReportingSettings, setPendingReportingSettings] = useState({
    reportName: reportData.title,
    subtitle: reportData.subtitle,
    period: {
      month: selectedPeriod.month,
      year: selectedPeriod.year,
      viewMode: selectedPeriod.viewMode || "monthly",
      activeQuarter: selectedPeriod.activeQuarter || 1,
    },
    allowComments: false,
    includeDisclaimer: false,
  });

  // Local state to track pending changes (before save)
  const [pendingPeriod, setPendingPeriod] =
    useState<SelectedPeriod>(selectedPeriod);

  // Update pending period when selected period changes from parent
  useEffect(() => {
    setPendingPeriod(selectedPeriod);
  }, [selectedPeriod]);

  // Sync local state when reportData.title changes from parent
  useEffect(() => {
    console.log("reportData.title changed to:", reportData.title);
    setReportingSettings((prev) => ({
      ...prev,
      reportName: reportData.title,
    }));
    setPendingReportingSettings((prev) => ({
      ...prev,
      reportName: reportData.title,
    }));
  }, [reportData.title]);

  // Sync local state when reportData.subtitle changes from parent
  useEffect(() => {
    console.log("reportData.subtitle changed to:", reportData.subtitle);
    setReportingSettings((prev) => ({
      ...prev,
      subtitle: reportData.subtitle,
    }));
    setPendingReportingSettings((prev) => ({
      ...prev,
      subtitle: reportData.subtitle,
    }));
  }, [reportData.subtitle]);

  // State for error handling
  const [dataError, setDataError] = useState<string | null>(null);

  // State for header customization
  const [headerSettings, setHeaderSettings] = useState({
    background:
      (reportData as any).headerSettings?.background ??
      ("no-fill" as "no-fill" | "color-fill" | "image-fill"),
    backgroundColor:
      (reportData as any).headerSettings?.backgroundColor ?? "#ffffff",
    backgroundImage:
      (reportData as any).headerSettings?.backgroundImage ??
      (null as string | null),
    textAlignment:
      (reportData as any).headerSettings?.textAlignment ??
      ("center" as "left" | "center" | "right"),
    textColor: (reportData as any).headerSettings?.textColor ?? "#1f2937",
    selectedLogo: (reportData as any).headerSettings?.selectedLogo ?? "logo1",
    showPublishingData:
      (reportData as any).headerSettings?.showPublishingData ?? true,
  });

  // Sync headerSettings when parent reportData.headerSettings changes (e.g., after loading a saved report)
  useEffect(() => {
    const saved = (reportData as any).headerSettings;
    if (!saved) return;
    try {
      const prevJson = JSON.stringify(headerSettings);
      const nextJson = JSON.stringify(saved);
      if (prevJson !== nextJson) {
        setHeaderSettings(saved);
        // If editor drawer is closed, also sync the pending state so preview matches immediately
        if (!isSheetOpen) {
          setPendingHeaderSettings(saved);
        }
      }
    } catch {
      setHeaderSettings(saved);
      if (!isSheetOpen) setPendingHeaderSettings(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [(reportData as any).headerSettings]);

  // State for header customization drawer
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  // State for drawer mode (online vs print)
  const [drawerMode, setDrawerMode] = useState<"online" | "print">("online");

  // Temporary state for pending changes (before applying) - this will be used for live preview
  const [pendingHeaderSettings, setPendingHeaderSettings] =
    useState(headerSettings);

  // State for available years

  // State for fiscal range picker
  const [isFiscalRangePickerOpen, setIsFiscalRangePickerOpen] = useState(false);
  const [rangeType, setRangeType] = useState<
    "monthly" | "quarterly" | "yearly"
  >("monthly");
  const [selectedFiscalYear, setSelectedFiscalYear] = useState("2024/2025");
  const [selectedFiscalMonth, setSelectedFiscalMonth] = useState("Jul");

  // Logo options for the dropdown
  const [logoOptions, setLogoOptions] = useState([
    { id: "logo1", name: "Company Logo 1", src: "/download.jpeg" },
  ]);

  // Sync pending settings when header customization drawer opens
  useEffect(() => {
    if (isSheetOpen) {
      setPendingHeaderSettings(headerSettings);
      setDrawerMode("online"); // Reset to online mode when opening
    }
  }, [isSheetOpen, headerSettings]);

  // Sync pending reporting settings when reporting settings drawer opens
  useEffect(() => {
    if (isReportingSettingsOpen) {
      console.log(
        "Opening reporting settings drawer, current selectedPeriod:",
        selectedPeriod
      );
      console.log("Setting pendingReportingSettings to match selectedPeriod");
      console.log("Available years:", availableYears);
      setPendingReportingSettings({
        reportName: reportData.title,
        subtitle: reportData.subtitle,
        period: {
          month: selectedPeriod.month,
          year: selectedPeriod.year,
          viewMode: selectedPeriod.viewMode || "monthly",
          activeQuarter: selectedPeriod.activeQuarter || 1,
        },
        allowComments: false,
        includeDisclaimer: false,
      });
    }
  }, [
    isReportingSettingsOpen,
    selectedPeriod,
    reportData.title,
    reportData.subtitle,
    availableYears,
  ]);

  // Sync reporting settings period with selected period
  useEffect(() => {
    setReportingSettings((prev) => ({
      ...prev,
      period: {
        month: selectedPeriod.month,
        year: selectedPeriod.year,
        viewMode: selectedPeriod.viewMode,
        activeQuarter: selectedPeriod.activeQuarter,
      },
    }));

    // Also sync pending settings if drawer is open
    if (isReportingSettingsOpen) {
      setPendingReportingSettings((prev) => ({
        ...prev,
        period: {
          month: selectedPeriod.month,
          year: selectedPeriod.year,
          viewMode: selectedPeriod.viewMode,
          activeQuarter: selectedPeriod.activeQuarter,
        },
      }));
    }
  }, [
    selectedPeriod.month,
    selectedPeriod.year,
    selectedPeriod.viewMode,
    selectedPeriod.activeQuarter,
    isReportingSettingsOpen,
  ]);

  // Get the current display settings - either pending (for live preview) or actual (when drawer is closed)
  const getCurrentDisplaySettings = () => {
    return isSheetOpen ? pendingHeaderSettings : headerSettings;
  };

  // Handle logo upload
  const handleLogoUpload = (file: File) => {
    console.log("Logo upload started with file:", file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const newLogoId = `custom-${Date.now()}`;
      const newLogo = {
        id: newLogoId,
        name: `Custom Logo ${logoOptions.length + 1}`,
        src: result,
      };

      console.log("New logo created:", newLogo);

      // Add to logo options
      setLogoOptions((prev) => [...prev, newLogo]);

      // Update pending settings to use the new logo
      setPendingHeaderSettings((prev) => ({
        ...prev,
        selectedLogo: newLogoId,
      }));

      console.log("Logo upload completed, selectedLogo updated to:", newLogoId);

      // Reset the file input
      const fileInput = document.getElementById(
        "logoUpload"
      ) as HTMLInputElement;
      if (fileInput) {
        fileInput.value = "";
      }

      // Force a re-render to update the dropdown selection
      setTimeout(() => {
        setPendingHeaderSettings((prev) => ({ ...prev }));
      }, 100);
    };
    reader.readAsDataURL(file);
  };

  // Get month name from month number
  const getMonthName = (monthNum: string) => {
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
    return months[parseInt(monthNum) - 1];
  };

  // Get quarter name from quarter number
  const getQuarterName = (quarter: number) => {
    const quarters = {
      1: "Q1 (Jan-Mar)",
      2: "Q2 (Apr-Jun)",
      3: "Q3 (Jul-Sep)",
      4: "Q4 (Oct-Dec)",
    };
    return quarters[quarter as 1 | 2 | 3 | 4];
  };

  // Get display text for the selected period
  const getSelectedPeriodText = () => {
    switch (selectedPeriod.viewMode) {
      case "monthly":
        return `${getMonthName(selectedPeriod.month)} ${selectedPeriod.year}`;
      case "quarterly":
        return `${getQuarterName(selectedPeriod.activeQuarter)} ${
          selectedPeriod.year
        }`;
      case "yearly":
        return `${selectedPeriod.year}`;
      default:
        console.log("default", "line", 353);
        return `${getMonthName(selectedPeriod.month)} ${selectedPeriod.year}`;
    }
  };

  // Helper to parse the date format from updateSourceMedia
  const parseDateString = useCallback((dateString: string) => {
    if (!dateString) return null;

    const [month, year] = dateString.split("-");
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

    return {
      month: monthMap[month.toLowerCase()],
      year: year,
    };
  }, []);

  // Check if month is in range
  const isMonthInRange = useCallback(
    (month: string, yearVal: string) => {
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear();
      const currentMonth = currentDate.getMonth() + 1; // JavaScript months are 0-based

      const yearNumber = parseInt(yearVal);
      const monthNumber = parseInt(month);

      // Don't allow future months
      if (yearNumber > currentYear) return false;
      if (yearNumber === currentYear && monthNumber >= currentMonth)
        return false;

      if (!dateRange.startDate || !dateRange.endDate) return true;

      const start = parseDateString(dateRange.startDate);
      const end = parseDateString(dateRange.endDate);

      if (!start || !end) return true;

      const startYear = parseInt(start.year);
      const endYear = parseInt(end.year);

      // If year is outside range, all months are out of range
      if (yearNumber < startYear || yearNumber > endYear) return false;

      // For start year, check if month >= start month
      if (yearNumber === startYear && monthNumber < parseInt(start.month)) {
        return false;
      }

      // For end year, check if month <= end month
      if (yearNumber === endYear && monthNumber > parseInt(end.month)) {
        return false;
      }

      return true;
    },
    [dateRange.startDate, dateRange.endDate, parseDateString]
  );

  // Check if quarter is in range
  const isQuarterInRange = useCallback(
    (quarter: number, yearVal: string) => {
      const currentDate = new Date();
      const currentYear = currentDate.getFullYear();
      const currentMonth = currentDate.getMonth() + 1; // JavaScript months are 0-based

      const yearNumber = parseInt(yearVal);

      // Don't allow future quarters
      if (yearNumber > currentYear) return false;

      // For current year, check if the quarter has fully passed
      if (yearNumber === currentYear) {
        const quarterEndMonth = quarter * 3; // Q1:3, Q2:6, Q3:9, Q4:12
        if (quarterEndMonth >= currentMonth) return false;
      }

      if (!dateRange.startDate || !dateRange.endDate) return true;

      const start = parseDateString(dateRange.startDate);
      const end = parseDateString(dateRange.endDate);

      if (!start || !end) return true;

      const startYear = parseInt(start.year);
      const endYear = parseInt(end.year);

      // If year is outside range, all quarters are out of range
      if (yearNumber < startYear || yearNumber > endYear) return false;

      // Determine start and end quarters based on months
      const getQuarterFromMonth = (month: string) => {
        const monthNum = parseInt(month);
        if (monthNum <= 3) return 1;
        if (monthNum <= 6) return 2;
        if (monthNum <= 9) return 3;
        return 4;
      };

      const startQuarter = getQuarterFromMonth(start.month);
      const endQuarter = getQuarterFromMonth(end.month);

      // For start year, check if quarter >= start quarter
      if (yearNumber === startYear && quarter < startQuarter) {
        return false;
      }

      // For end year, check if quarter <= end quarter
      if (yearNumber === endYear && quarter > endQuarter) {
        return false;
      }

      return true;
    },
    [dateRange.startDate, dateRange.endDate, parseDateString]
  );

  // Calculate available years based on the provided date range
  const generateAvailableYears = useCallback(() => {
    if (!dateRange.startDate || !dateRange.endDate)
      return [new Date().getFullYear()];

    const start = parseDateString(dateRange.startDate);
    const end = parseDateString(dateRange.endDate);
    console.log("start", start, "line", 470);
    console.log("end", end, "line", 471);

    if (!start || !end) return [new Date().getFullYear()];

    const startYear = parseInt(start.year);
    const endYear = parseInt(end.year);
    console.log("startYear", startYear, "endYear", endYear, "line", 477);

    const years = [];
    for (let year = startYear; year <= endYear; year++) {
      years.push(year);
    }
    console.log("years", years, "line", 483);

    return years;
  }, [dateRange.startDate, dateRange.endDate, parseDateString]);

  // Update available years when date range changes
  useEffect(() => {
    console.log("useEffect for availableYears triggered");
    console.log("dateRange.startDate:", dateRange.startDate);
    console.log("dateRange.endDate:", dateRange.endDate);
    const years = generateAvailableYears();
    console.log("Setting availableYears to:", years);
    setAvailableYears(years);
  }, [dateRange.startDate, dateRange.endDate, generateAvailableYears]);

  // Initialize fiscal state based on selectedPeriod
  useEffect(() => {
    const monthToName = {
      "01": "Jan",
      "02": "Feb",
      "03": "Mar",
      "04": "Apr",
      "05": "May",
      "06": "Jun",
      "07": "Jul",
      "08": "Aug",
      "09": "Sep",
      "10": "Oct",
      "11": "Nov",
      "12": "Dec",
    };

    const monthName =
      monthToName[selectedPeriod.month as keyof typeof monthToName] || "Jan";
    const year = selectedPeriod.year;

    // Determine fiscal year (assuming fiscal year starts in July)
    let fiscalYear: string;
    if (parseInt(selectedPeriod.month) >= 7) {
      // July onwards belongs to next fiscal year
      fiscalYear = `${year}/${parseInt(year) + 1}`;
    } else {
      // January to June belongs to current fiscal year
      fiscalYear = `${parseInt(year) - 1}/${year}`;
    }

    setSelectedFiscalMonth(monthName);
    setSelectedFiscalYear(fiscalYear);

    // Only set rangeType if it's monthly, quarterly, or yearly
    if (
      selectedPeriod.viewMode === "monthly" ||
      selectedPeriod.viewMode === "quarterly" ||
      selectedPeriod.viewMode === "yearly"
    ) {
      setRangeType(selectedPeriod.viewMode);
    }
  }, [selectedPeriod.month, selectedPeriod.year, selectedPeriod.viewMode]);

  // Get the month-year key in the format stored in Supabase (e.g., "january-2023")
  const getMonthYearKey = useCallback((numMonth: string, numYear: string) => {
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

    const monthIndex = parseInt(numMonth) - 1;
    const monthName = monthNames[monthIndex];

    return `${monthName}-${numYear}`;
  }, []);

  // Handler for fiscal range type change (monthly/quarterly)
  const handleRangeTypeChange = (value: "monthly" | "quarterly" | "yearly") => {
    console.log("Range type changed to:", value);
    setRangeType(value);

    // Update pending reporting settings with appropriate defaults
    setPendingReportingSettings((prev) => {
      const currentPeriod = prev.period;
      console.log("Current period before change:", currentPeriod);
      console.log("Selected period prop:", selectedPeriod);
      let updatedPeriod = { ...currentPeriod, viewMode: value };

      // Set appropriate defaults based on the new view mode
      if (value === "quarterly") {
        // Calculate which quarter contains the currently selected month
        // Use selectedPeriod.month instead of currentPeriod.month to get the actual current selection
        const monthInt = parseInt(selectedPeriod.month);
        const quarter =
          monthInt <= 3 ? 1 : monthInt <= 6 ? 2 : monthInt <= 9 ? 3 : 4;

        console.log(`Month ${selectedPeriod.month} maps to quarter ${quarter}`);

        updatedPeriod = {
          ...updatedPeriod,
          activeQuarter: quarter,
          month: selectedPeriod.month, // Keep the current month from selectedPeriod
        };
      } else if (value === "yearly") {
        // For yearly, set to January by default
        updatedPeriod = {
          ...updatedPeriod,
          month: "01",
        };
      } else if (value === "monthly") {
        // When switching to monthly, set to first month of current quarter
        const quarterToMonth = { 1: "01", 2: "04", 3: "07", 4: "10" };
        const month = quarterToMonth[selectedPeriod.activeQuarter];

        updatedPeriod = {
          ...updatedPeriod,
          month: month,
        };
      }

      console.log("Updated period after change:", updatedPeriod);
      return {
        ...prev,
        period: updatedPeriod,
      };
    });
  };

  // Handler for fiscal date selection
  const handleFiscalDateSelect = (year: string, month: string) => {
    console.log("Fiscal date selected:", year, month);
    setSelectedFiscalYear(year);
    setSelectedFiscalMonth(month);

    // Convert fiscal date to period format
    const fiscalYear = year.split("/")[1]; // Get the end year (e.g., "2025" from "2024/2025")
    const monthToNumber = {
      Jul: "07",
      Aug: "08",
      Sep: "09",
      Oct: "10",
      Nov: "11",
      Dec: "12",
      Jan: "01",
      Feb: "02",
      Mar: "03",
      Apr: "04",
      May: "05",
      Jun: "06",
    };

    const monthNum = monthToNumber[month as keyof typeof monthToNumber] || "01";

    // Calculate quarter if view mode is quarterly
    let activeQuarter: 1 | 2 | 3 | 4 = 1;
    if (rangeType === "quarterly") {
      const monthInt = parseInt(monthNum);
      if (monthInt <= 3) activeQuarter = 1;
      else if (monthInt <= 6) activeQuarter = 2;
      else if (monthInt <= 9) activeQuarter = 3;
      else activeQuarter = 4;
    }

    // Update pending reporting settings
    setPendingReportingSettings((prev) => ({
      ...prev,
      period: {
        ...prev.period,
        month: monthNum,
        year: fiscalYear,
        viewMode: rangeType,
        activeQuarter:
          rangeType === "quarterly" ? activeQuarter : prev.period.activeQuarter,
      },
    }));

    // Close the picker
    setIsFiscalRangePickerOpen(false);
  };

  // Get all months in a quarter
  const getQuarterMonths = useCallback((quarter: number) => {
    const quarterToMonths = {
      1: ["01", "02", "03"], // Q1: Jan, Feb, Mar
      2: ["04", "05", "06"], // Q2: Apr, May, Jun
      3: ["07", "08", "09"], // Q3: Jul, Aug, Sep
      4: ["10", "11", "12"], // Q4: Oct, Nov, Dec
    };
    return quarterToMonths[quarter as 1 | 2 | 3 | 4] || [];
  }, []);

  // Get current month and year from current selections
  const getCurrentMonthYear = useCallback(() => {
    // For quarterly view, convert quarter to corresponding first month
    if (pendingPeriod.viewMode === "quarterly") {
      const quarterMonths = {
        1: "01", // Jan-Mar (Q1)
        2: "04", // Apr-Jun (Q2)
        3: "07", // Jul-Sep (Q3)
        4: "10", // Oct-Dec (Q4)
      };
      return {
        month: quarterMonths[pendingPeriod.activeQuarter as 1 | 2 | 3 | 4],
        year: pendingPeriod.year,
      };
    }

    // For yearly view, return the first month of the year
    if (pendingPeriod.viewMode === "yearly") {
      return { month: "01", year: pendingPeriod.year };
    }

    return { month: pendingPeriod.month, year: pendingPeriod.year };
  }, [
    pendingPeriod.month,
    pendingPeriod.year,
    pendingPeriod.viewMode,
    pendingPeriod.activeQuarter,
  ]);

  // Check if data is available for the selected period
  const isDataAvailableForPeriod = useCallback(
    (period: SelectedPeriod): boolean => {
      if (!preloadedFinancialData) return false;

      // Get the key for the data in the format it's stored
      let key: string;

      if (period.viewMode === "quarterly") {
        // For quarterly view, check if data exists for the first month of the quarter
        const quarterStartMonth =
          period.activeQuarter === 1
            ? "01"
            : period.activeQuarter === 2
            ? "04"
            : period.activeQuarter === 3
            ? "07"
            : "10";
        key = getMonthYearKey(quarterStartMonth, period.year);
      } else if (period.viewMode === "yearly") {
        // For yearly view, check if data exists for the first month of the year
        key = getMonthYearKey("01", period.year);
      } else {
        // For monthly view, use the month directly
        key = getMonthYearKey(period.month, period.year);
      }

      return !!preloadedFinancialData[key];
    },
    [preloadedFinancialData, getMonthYearKey]
  );

  // Handler functions for date changes (update pending state only)
  const handleMonthChange = (value: string) => {
    setPendingPeriod((prev) => ({ ...prev, month: value }));
    setIsDatePickerOpen(false);
  };

  const handleEndMonthChange = (value: string) => {
    setPendingPeriod((prev) => ({ ...prev, endMonth: value }));
  };

  const handleYearChange = (value: string) => {
    setPendingPeriod((prev) => ({ ...prev, year: value }));
    // Don't close picker yet, let user select month first
  };

  const handleQuarterChange = (quarter: 1 | 2 | 3 | 4) => {
    setPendingPeriod((prev) => ({
      ...prev,
      activeQuarter: quarter,
      // Set the first month of the quarter
      month:
        quarter === 1
          ? "01"
          : quarter === 2
          ? "04"
          : quarter === 3
          ? "07"
          : "10",
    }));
    setIsDatePickerOpen(false);
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setPendingPeriod((prev) => {
      if (mode === "quarterly") {
        // Calculate quarter from current month
        const monthInt = parseInt(prev.month);
        const quarter =
          monthInt <= 3 ? 1 : monthInt <= 6 ? 2 : monthInt <= 9 ? 3 : 4;
        return { ...prev, viewMode: mode, activeQuarter: quarter };
      } else {
        // Set month to first month of current quarter
        const quarterToMonth = { 1: "01", 2: "04", 3: "07", 4: "10" };
        return {
          ...prev,
          viewMode: mode,
          month: quarterToMonth[prev.activeQuarter],
        };
      }
    });
  };

  // Render month options
  const renderMonthOptions = () => {
    const months = [
      { num: "01", name: "Jan" },
      { num: "02", name: "Feb" },
      { num: "03", name: "Mar" },
      { num: "04", name: "Apr" },
      { num: "05", name: "May" },
      { num: "06", name: "Jun" },
      { num: "07", name: "Jul" },
      { num: "08", name: "Aug" },
      { num: "09", name: "Sep" },
      { num: "10", name: "Oct" },
      { num: "11", name: "Nov" },
      { num: "12", name: "Dec" },
    ];

    return months.map((m) => {
      // Check if the month is within the date range
      const inRange = isMonthInRange(m.num, pendingPeriod.year);

      // Check if data is available for this month
      const hasData = preloadedFinancialData
        ? !!preloadedFinancialData[getMonthYearKey(m.num, pendingPeriod.year)]
        : true;

      // Month is only selectable if it's in range AND has data
      const isSelectable = inRange && hasData;

      return (
        <div
          key={m.num}
          onClick={() => {
            if (isSelectable) {
              handleMonthChange(m.num);
            }
          }}
          className={cn(
            "py-1.5 text-center text-xs",
            isSelectable
              ? "cursor-pointer hover:bg-muted"
              : "cursor-not-allowed opacity-40",
            pendingPeriod.month === m.num
              ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
              : ""
          )}
        >
          {m.name}
        </div>
      );
    });
  };

  // Apply the pending changes and update financial data
  useEffect(() => {
    if (!isDatePickerOpen) {
      // When date picker closes, apply changes
      const changes: Partial<SelectedPeriod> = {};

      if (pendingPeriod.viewMode !== selectedPeriod.viewMode) {
        changes.viewMode = pendingPeriod.viewMode;
      }
      if (pendingPeriod.month !== selectedPeriod.month) {
        changes.month = pendingPeriod.month;
      }
      if (pendingPeriod.year !== selectedPeriod.year) {
        changes.year = pendingPeriod.year;
      }
      if (pendingPeriod.endMonth !== selectedPeriod.endMonth) {
        changes.endMonth = pendingPeriod.endMonth;
      }
      if (pendingPeriod.activeQuarter !== selectedPeriod.activeQuarter) {
        changes.activeQuarter = pendingPeriod.activeQuarter;
      }

      // Apply all changes at once if there are any
      if (Object.keys(changes).length > 0) {
        // Check if data is available for this period
        const newPeriod = { ...selectedPeriod, ...changes };
        const hasData = isDataAvailableForPeriod(newPeriod);

        if (!hasData && preloadedFinancialData) {
          console.log(
            `No financial data available for ${getSelectedPeriodText()} in pre-loaded data`
          );
        }

        // Apply changes to parent component
        onPeriodChange(changes);
      }
    }
  }, [
    isDatePickerOpen,
    pendingPeriod,
    selectedPeriod,
    onPeriodChange,
    isDataAvailableForPeriod,
    preloadedFinancialData,
  ]);

  // Close date picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (isDatePickerOpen && !target.closest(".date-picker-container")) {
        setIsDatePickerOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isDatePickerOpen]);

  // Return the component regardless of loading state - parent handles the main loading state
  return (
    <div className="report-section" data-block-id="title-section">
      <Card className="w-full">
        <CardContent
          className="p-6 relative group"
          style={{
            backgroundColor:
              getCurrentDisplaySettings().background === "color-fill"
                ? getCurrentDisplaySettings().backgroundColor
                : "transparent",
            backgroundImage:
              getCurrentDisplaySettings().background === "image-fill" &&
              getCurrentDisplaySettings().backgroundImage
                ? `url(${getCurrentDisplaySettings().backgroundImage})`
                : "none",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          {/* Semi-transparent overlay for background images to improve text readability */}
          {getCurrentDisplaySettings().background === "image-fill" &&
            getCurrentDisplaySettings().backgroundImage && (
              <div className="absolute inset-0 bg-black/20 pointer-events-none" />
            )}
          {/* Logo Section */}
          <div className="flex justify-center mb-4 relative z-10">
            <div
              className="w-50 h-50 flex items-center justify-center bg-background border border-border rounded-xl overflow-hidden cursor-pointer hover:border-blue-300 transition-colors"
              onClick={() => setIsSheetOpen(true)}
            >
              <img
                src={
                  logoOptions.find(
                    (logo) =>
                      logo.id === getCurrentDisplaySettings().selectedLogo
                  )?.src || "/download.jpeg"
                }
                alt="Company Logo"
                className="w-full h-full object-cover"
                onLoad={() => console.log("Image loaded successfully")}
                onError={(e) => {
                  console.error("Image failed to load:", e);
                  // Fallback to placeholder if image fails to load
                  const target = e.target as HTMLImageElement;
                  target.style.display = "none";
                  const fallback = target.nextElementSibling as HTMLElement;
                  if (fallback) fallback.style.display = "flex";
                }}
              />
              {/* Fallback placeholder */}
              <div
                className="w-full h-full bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg"
                style={{ display: "none" }}
              >
                <svg
                  className="w-10 h-10 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2zm0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Title Section */}
          <div
            className="text-center mb-6 relative z-10"
            style={{
              textAlign: getCurrentDisplaySettings().textAlignment as any,
            }}
          >
            {/* Title with editable visual cues */}
            <div className="relative group/title">
              <h1
                className={cn(
                  "text-3xl font-bold mb-2 rounded px-2 py-1 transition-all duration-200",
                  "border-2 border-dashed border-transparent",
                  loggedIn
                    ? "cursor-pointer hover:bg-muted hover:border-blue-300 hover:border-solid"
                    : "cursor-default",
                  getCurrentDisplaySettings().textColor === "#1f2937" &&
                    getCurrentDisplaySettings().background !== "image-fill"
                    ? "text-foreground"
                    : ""
                )}
                style={{
                  color:
                    getCurrentDisplaySettings().background === "image-fill"
                      ? getCurrentDisplaySettings().textColor
                      : getCurrentDisplaySettings().textColor === "#1f2937"
                      ? undefined // Use CSS classes for proper dark mode support
                      : getCurrentDisplaySettings().textColor,
                  textShadow:
                    getCurrentDisplaySettings().background === "image-fill"
                      ? "2px 2px 4px rgba(0,0,0,0.7)"
                      : "none",
                }}
                onClick={(e) => {
                  e.preventDefault();
                  console.log(
                    "Title clicked, opening reporting settings drawer..."
                  );
                  console.log("Current state:", {
                    isReportingSettingsOpen,
                    reportingSettings,
                  });
                  setIsReportingSettingsOpen(true);
                }}
                title="Click to edit report title"
              >
                {isReportingSettingsOpen && pendingReportingSettings.reportName
                  ? pendingReportingSettings.reportName
                  : reportData.title}
              </h1>
              {/* Edit icon that appears on hover */}
              {loggedIn && (
                <div className="absolute -top-2 -right-2 opacity-0 group-hover/title:opacity-100 transition-opacity duration-200">
                  <div className="w-6 h-6 bg-blue-500 dark:bg-blue-600 rounded-full flex items-center justify-center shadow-lg">
                    <svg
                      className="w-3 h-3 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                  </div>
                </div>
              )}
            </div>

            {/* Subtitle with editable visual cues */}
            <div className="relative group/subtitle">
              <p
                className={cn(
                  "text-lg rounded px-2 py-1 transition-all duration-200",
                  "border-2 border-dashed border-transparent",
                  loggedIn
                    ? "cursor-pointer hover:bg-muted hover:border-blue-300 hover:border-solid"
                    : "cursor-default",
                  getCurrentDisplaySettings().textColor === "#1f2937" &&
                    getCurrentDisplaySettings().background !== "image-fill"
                    ? "text-muted-foreground"
                    : ""
                )}
                style={{
                  color:
                    getCurrentDisplaySettings().background === "image-fill"
                      ? getCurrentDisplaySettings().textColor === "#1f2937"
                        ? "#6b7280"
                        : getCurrentDisplaySettings().textColor
                      : getCurrentDisplaySettings().textColor === "#1f2937"
                      ? undefined // Use CSS classes for proper dark mode support
                      : getCurrentDisplaySettings().textColor,
                  textShadow:
                    getCurrentDisplaySettings().background === "image-fill"
                      ? "1px 1px 2px rgba(0,0,0,0.7)"
                      : "none",
                }}
                onClick={(e) => {
                  e.preventDefault();
                  console.log(
                    "Subtitle clicked, opening reporting settings drawer..."
                  );
                  setIsReportingSettingsOpen(true);
                }}
                title="Click to edit report subtitle"
              >
                {isReportingSettingsOpen && pendingReportingSettings.subtitle
                  ? pendingReportingSettings.subtitle
                  : reportData.subtitle}
              </p>
              {/* Edit icon that appears on hover */}
              {loggedIn && (
                <div className="absolute -top-2 -right-2 opacity-0 group-hover/subtitle:opacity-100 transition-opacity duration-200">
                  <div className="w-6 h-6 bg-blue-500 dark:bg-blue-600 rounded-full flex items-center justify-center shadow-lg">
                    <svg
                      className="w-3 h-3 text-white"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                      />
                    </svg>
                  </div>
                </div>
              )}
            </div>

            {/* Active Filters Display */}
            {isFilterActive && (
              <div className="mt-4 text-center">
                <div className="text-sm text-muted-foreground mb-2">
                  Filters Applied:
                </div>
                <div className="text-sm text-foreground space-y-1">
                  {Object.values(filters)
                    .filter((f) => f.selectedValues.length > 0)
                    .map((filter) => {
                      const dimensionLabels = {
                        accounts: "Accounts",
                        classes: "Classes",
                        departments: "Departments",
                        locations: "Locations",
                        subsidiaries: "Subsidiaries",
                      };
                      const values = filter.selectedValues
                        .map((v) => v.name)
                        .join(", ");
                      return (
                        <div key={filter.id}>
                          <span className="font-medium">
                            {dimensionLabels[filter.type]}:
                          </span>{" "}
                          {values}
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>

          {/* Period Selection - Shows pending changes when reporting settings drawer is open */}
          {loggedIn && getCurrentDisplaySettings().showPublishingData && (
            <div
              className="relative z-10"
              style={{
                display: "flex",
                justifyContent:
                  getCurrentDisplaySettings().textAlignment === "left"
                    ? "flex-start"
                    : getCurrentDisplaySettings().textAlignment === "right"
                    ? "flex-end"
                    : "center",
              }}
            >
              <div className="inline-flex items-center space-x-2 bg-background border border-border rounded-lg px-4 py-2 shadow-sm">
                <span
                  className={cn(
                    "text-sm font-medium",
                    getCurrentDisplaySettings().textColor === "#1f2937" &&
                      getCurrentDisplaySettings().background !== "image-fill"
                      ? "text-foreground"
                      : ""
                  )}
                  style={{
                    color:
                      getCurrentDisplaySettings().background === "image-fill"
                        ? getCurrentDisplaySettings().textColor
                        : getCurrentDisplaySettings().textColor === "#1f2937"
                        ? undefined // Use CSS classes for proper dark mode support
                        : getCurrentDisplaySettings().textColor,
                  }}
                >
                  {/* Period: */}
                </span>
                <span
                  className={cn(
                    "text-sm font-medium",
                    getCurrentDisplaySettings().textColor === "#1f2937" &&
                      getCurrentDisplaySettings().background !== "image-fill"
                      ? "text-foreground"
                      : ""
                  )}
                  style={{
                    color:
                      getCurrentDisplaySettings().background === "image-fill"
                        ? getCurrentDisplaySettings().textColor
                        : getCurrentDisplaySettings().textColor === "#1f2937"
                        ? undefined // Use CSS classes for proper dark mode support
                        : getCurrentDisplaySettings().textColor,
                  }}
                >
                  Period:
                </span>

                <div className="relative date-picker-container">
                  <div
                    className="text-lg font-semibold text-foreground border-b-2 border-dashed border-gray-400 hover:border-[#0074C7] cursor-pointer transition-colors duration-200 inline-block"
                    onClick={() => setIsDatePickerOpen(!isDatePickerOpen)}
                  >
                    {getSelectedPeriodText()}
                  </div>

                  {/* Date Picker dropdown */}
                  {isDatePickerOpen && loggedIn && permissions?.canEdit && (
                    <div className="absolute top-full right-0 mt-1 bg-background border border-border rounded-md shadow-lg z-10 flex flex-col w-[320px]">
                      {/* View toggle */}
                      <div className="flex border-b border-border">
                        <button
                          className={cn(
                            "flex-1 py-1.5 text-xs",
                            pendingPeriod.viewMode === "monthly"
                              ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                              : "hover:bg-muted"
                          )}
                          onClick={() => handleViewModeChange("monthly")}
                        >
                          Monthly View
                        </button>
                        <button
                          className={cn(
                            "flex-1 py-1.5 text-xs",
                            pendingPeriod.viewMode === "quarterly"
                              ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                              : "hover:bg-muted"
                          )}
                          onClick={() => handleViewModeChange("quarterly")}
                        >
                          Quarterly View
                        </button>
                      </div>

                      {/* Selection area */}
                      <div className="flex">
                        {/* Year selection (left column) */}
                        <div className="w-[35%] border-r border-border max-h-64 overflow-y-auto py-1">
                          {availableYears.map((yearVal) => (
                            <div
                              key={yearVal}
                              onClick={() =>
                                handleYearChange(yearVal.toString())
                              }
                              className={cn(
                                "py-1.5 px-3 cursor-pointer hover:bg-muted flex items-center text-xs",
                                parseInt(pendingPeriod.year) === yearVal &&
                                  "bg-[#0074C7]/10 relative"
                              )}
                            >
                              {parseInt(pendingPeriod.year) === yearVal && (
                                <div className="absolute left-0 top-0 w-1 h-full bg-[#0074C7]"></div>
                              )}
                              <span>{yearVal}</span>
                            </div>
                          ))}
                        </div>

                        {/* Month/Quarter selection (right column) */}
                        <div className="w-[65%] py-1">
                          {pendingPeriod.viewMode === "monthly" ? (
                            <div className="grid grid-cols-3 gap-0.5">
                              {renderMonthOptions()}
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-1 p-1">
                              {[1, 2, 3, 4].map((q) => {
                                // Check if quarter is in range
                                const inRange = isQuarterInRange(
                                  q,
                                  pendingPeriod.year
                                );

                                // Check if data exists for this quarter (check first month of quarter)
                                const quarterStartMonth =
                                  q === 1
                                    ? "01"
                                    : q === 2
                                    ? "04"
                                    : q === 3
                                    ? "07"
                                    : "10";
                                const hasData = preloadedFinancialData
                                  ? !!preloadedFinancialData[
                                      getMonthYearKey(
                                        quarterStartMonth,
                                        pendingPeriod.year
                                      )
                                    ]
                                  : true;

                                const isSelectable = inRange && hasData;

                                return (
                                  <div
                                    key={q}
                                    onClick={() => {
                                      if (isSelectable) {
                                        handleQuarterChange(q as 1 | 2 | 3 | 4);
                                      }
                                    }}
                                    className={cn(
                                      "py-2 px-2 text-center text-xs rounded",
                                      isSelectable
                                        ? "cursor-pointer hover:bg-muted"
                                        : "cursor-not-allowed opacity-40",
                                      pendingPeriod.activeQuarter === q
                                        ? "bg-[#0074C7]/10 text-[#0074C7] font-medium"
                                        : ""
                                    )}
                                  >
                                    {getQuarterName(q)}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Edit Header Button - appears on hover, positioned below period section */}
          {loggedIn && permissions?.canEdit && (
            <div className="flex justify-center mt-4 opacity-0 group-hover:opacity-100 transition-opacity">
              <Button
                size="sm"
                variant="outline"
                className="bg-background/90 backdrop-blur-sm border-blue-300 text-blue-700 hover:bg-blue-50 dark:bg-gray-800 dark:text-blue-300 dark:border-gray-600 dark:hover:bg-gray-700 dark:backdrop-blur-none"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsSheetOpen(true);
                }}
              >
                Edit Header
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Header Settings Custom Drawer */}
      {loggedIn && isSheetOpen && (
        <div className="fixed top-16 bottom-0 left-0 right-0 z-50 flex justify-end">
          {/* Backdrop for click outside */}
          <div
            className="flex-1"
            onClick={() => {
              // Reset pending settings to current settings and close drawer
              setPendingHeaderSettings(headerSettings);
              setIsSheetOpen(false);
            }}
          />
          {/* Custom Drawer Content */}
          <div className="w-[33vw] max-w-md h-full bg-background border-l border-border transform transition-transform duration-300 ease-in-out flex flex-col">
            {/* Content - Scrollable Area */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-6 space-y-6">
                {/* Online/Print Toggle */}
                <div className="space-y-4">
                  {/* <h3 className="font-medium text-foreground">Mode</h3> */}
                  <div className="flex space-x-2 justify-center items-center">
                    <button
                      onClick={() => setDrawerMode("online")}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                        drawerMode === "online"
                          ? "bg-blue-100 text-blue-700 "
                          : "bg-secondary text-muted-foreground hover:bg-secondary"
                      }`}
                    >
                      Online
                    </button>
                    <button
                      onClick={() => setDrawerMode("print")}
                      className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                        drawerMode === "print"
                          ? "bg-blue-100 text-blue-700  border-blue-300"
                          : "bg-secondary text-muted-foreground  hover:bg-secondary"
                      }`}
                    >
                      Print
                    </button>
                  </div>
                </div>

                <Separator />

                {/* Online Mode Content */}
                {drawerMode === "online" && (
                  <>
                    {/* Background Section */}
                    <div className="space-y-4">
                      <h3 className="font-medium text-foreground">
                        Background
                      </h3>
                      <RadioGroup
                        value={pendingHeaderSettings.background}
                        onValueChange={(value) =>
                          setPendingHeaderSettings((prev) => ({
                            ...prev,
                            background: value as
                              | "no-fill"
                              | "color-fill"
                              | "image-fill",
                          }))
                        }
                      >
                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="no-fill" id="no-fill" />
                            <Label htmlFor="no-fill">No Fill</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem
                              value="color-fill"
                              id="color-fill"
                            />
                            <Label htmlFor="color-fill">Color Fill</Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem
                              value="image-fill"
                              id="image-fill"
                            />
                            <Label htmlFor="image-fill">Image Fill</Label>
                          </div>
                        </div>
                      </RadioGroup>

                      {/* Background Color Picker */}
                      {pendingHeaderSettings.background === "color-fill" && (
                        <div className="flex items-center justify-between">
                          <Label htmlFor="backgroundColor" className="text-sm">
                            Background Color
                          </Label>
                          <input
                            type="color"
                            id="backgroundColor"
                            value={pendingHeaderSettings.backgroundColor}
                            onChange={(e) =>
                              setPendingHeaderSettings((prev) => ({
                                ...prev,
                                backgroundColor: e.target.value,
                              }))
                            }
                            className="w-10 h-10 rounded-md border border-border cursor-pointer"
                          />
                        </div>
                      )}

                      {/* Background Image Upload */}
                      {pendingHeaderSettings.background === "image-fill" && (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <Label
                              htmlFor="backgroundImage"
                              className="text-sm"
                            >
                              Background Image
                            </Label>
                            <input
                              type="file"
                              id="backgroundImage"
                              accept="image/*"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const reader = new FileReader();
                                  reader.onload = (event) => {
                                    const result = event.target
                                      ?.result as string;
                                    setPendingHeaderSettings((prev) => ({
                                      ...prev,
                                      backgroundImage: result,
                                    }));
                                  };
                                  reader.readAsDataURL(file);
                                }
                              }}
                              className="hidden"
                            />
                            <button
                              onClick={() =>
                                document
                                  .getElementById("backgroundImage")
                                  ?.click()
                              }
                              className="px-3 py-2 bg-blue-600 text-white text-xs rounded-md hover:bg-blue-700 transition-colors"
                            >
                              Upload Image
                            </button>
                          </div>

                          {/* Preview uploaded image */}
                          {pendingHeaderSettings.backgroundImage && (
                            <div className="space-y-2">
                              <Label className="text-xs text-muted-foreground">
                                Preview:
                              </Label>
                              <div className="relative">
                                <img
                                  src={pendingHeaderSettings.backgroundImage}
                                  alt="Background preview"
                                  className="w-full h-20 object-cover rounded-md border border-border"
                                />
                                <button
                                  onClick={() =>
                                    setPendingHeaderSettings((prev) => ({
                                      ...prev,
                                      backgroundImage: null,
                                    }))
                                  }
                                  className="absolute top-1 right-1 w-5 h-5 bg-red-50 dark:bg-red-900/200 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600"
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    <Separator />

                    {/* Header Section */}
                    <div className="space-y-4">
                      <h3 className="font-medium text-foreground">Header</h3>

                      {/* Text Alignment */}
                      <div className="flex items-center justify-between">
                        <Label htmlFor="textAlignment" className="text-sm">
                          Text Alignment
                        </Label>
                        <Select
                          value={pendingHeaderSettings.textAlignment}
                          onValueChange={(value) =>
                            setPendingHeaderSettings((prev) => ({
                              ...prev,
                              textAlignment: value as
                                | "left"
                                | "center"
                                | "right",
                            }))
                          }
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="left">Left</SelectItem>
                            <SelectItem value="center">Center</SelectItem>
                            <SelectItem value="right">Right</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {/* Text Color */}
                      <div className="flex items-center justify-between">
                        <Label htmlFor="textColor" className="text-sm">
                          Text Color
                        </Label>
                        <input
                          type="color"
                          id="textColor"
                          value={pendingHeaderSettings.textColor}
                          onChange={(e) =>
                            setPendingHeaderSettings((prev) => ({
                              ...prev,
                              textColor: e.target.value,
                            }))
                          }
                          className="w-10 h-10 rounded-md border border-border cursor-pointer"
                        />
                      </div>
                    </div>

                    <Separator />

                    {/* Logo Section */}
                    <div
                      className="space-y-4 relative"
                      style={{ zIndex: 999999, overflow: "visible" }}
                    >
                      {/* <h3 className="font-medium text-foreground">Logo</h3> */}
                      <div className="space-y-3">
                        <div className="flex items-center">
                          <Label
                            htmlFor="selectedLogo"
                            className="text-foreground mr-20 font-medium"
                          >
                            Logo
                          </Label>
                          <Select
                            value={
                              logoOptions.find(
                                (logo) =>
                                  logo.id === pendingHeaderSettings.selectedLogo
                              )
                                ? pendingHeaderSettings.selectedLogo
                                : "logo1"
                            }
                            onValueChange={(value) => {
                              console.log(
                                "Logo dropdown selection changed to:",
                                value
                              );
                              if (value === "upload-new") {
                                // Trigger file upload when "Upload New Logo" is selected
                                console.log(
                                  "Triggering file upload for new logo"
                                );
                                const fileInput =
                                  document.getElementById("logoUpload");
                                if (fileInput) {
                                  fileInput.click();
                                } else {
                                  console.error("File input element not found");
                                }
                              } else {
                                console.log("Setting selected logo to:", value);
                                setPendingHeaderSettings((prev) => ({
                                  ...prev,
                                  selectedLogo: value,
                                }));
                              }
                            }}
                          >
                            <SelectTrigger className="w-50">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent
                              className="z-[9999999] relative"
                              style={{
                                position: "fixed",
                                zIndex: 9999999,
                                maxHeight: "200px",
                                overflowY: "auto",
                                backgroundColor: "white",
                                border: "1px solid #e5e7eb",
                                borderRadius: "6px",
                                boxShadow:
                                  "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
                              }}
                            >
                              {logoOptions.map((logo) => (
                                <SelectItem key={logo.id} value={logo.id}>
                                  <div className="flex items-center gap-2">
                                    <img
                                      src={logo.src}
                                      alt={logo.name}
                                      className="w-4 h-4 object-contain"
                                    />
                                    {logo.name}
                                  </div>
                                </SelectItem>
                              ))}
                              <SelectItem
                                value="upload-new"
                                className="border-t border-border"
                              >
                                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400">
                                  <Plus className="w-3 h-3" />
                                  Upload New Logo
                                </div>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Logo Upload Section */}
                        <div className="space-y-2">
                          <input
                            type="file"
                            id="logoUpload"
                            accept="image/*"
                            onChange={(e) => {
                              console.log("File input change event triggered");
                              const file = e.target.files?.[0];
                              if (file) {
                                console.log(
                                  "File selected:",
                                  file.name,
                                  file.size
                                );
                                handleLogoUpload(file);
                              } else {
                                console.log("No file selected");
                              }
                            }}
                            className="hidden"
                          />
                        </div>

                        {/* Current Logo Preview */}
                      </div>
                    </div>

                    <Separator />

                    {/* Publishing Data Section */}
                    <div className="flex items-center">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          id="showPublishingData"
                          checked={pendingHeaderSettings.showPublishingData}
                          onCheckedChange={(checked) =>
                            setPendingHeaderSettings((prev) => ({
                              ...prev,
                              showPublishingData: checked === true,
                            }))
                          }
                        />
                        <Label htmlFor="showPublishingData" className="text-sm">
                          Show Publishing Data
                        </Label>
                      </div>
                      <div className="w-5 h-5 bg-secondary rounded-full flex items-center justify-center">
                        <HelpCircle className="w-3 h-3 text-muted-foreground" />
                      </div>
                    </div>
                  </>
                )}

                {/* Print Mode Content */}
                {drawerMode === "print" && (
                  <div className="space-y-4">
                    <h3 className="font-medium text-foreground">
                      Print Settings
                    </h3>
                    <h2 className="text-8xl font-bold text-yellow-600 dark:text-yellow-400 mb-4">
                      🚧
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      under construction
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Footer with Apply/Cancel Buttons */}
            <div className="border-t border-border p-6">
              <div className="flex justify-end space-x-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    // Reset pending settings to current settings and close drawer
                    setPendingHeaderSettings(headerSettings);
                    setIsSheetOpen(false);
                  }}
                  className="px-4 py-2"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    // Apply and persist the pending changes to header settings
                    setHeaderSettings(pendingHeaderSettings);
                    onContentChange(
                      "headerSettings" as any,
                      pendingHeaderSettings as any
                    );
                    setIsSheetOpen(false);
                  }}
                  className="px-4 py-2 border-blue-300"
                >
                  Apply Changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reporting Settings Drawer */}
      {loggedIn && isReportingSettingsOpen && (
        <div className="fixed top-16 bottom-0 left-0 right-0 z-50 flex justify-end">
          {/* Backdrop for click outside */}
          <div
            className="flex-1"
            onClick={() => {
              // Reset pending settings to current settings and close drawer
              setPendingReportingSettings(reportingSettings);
              setIsReportingSettingsOpen(false);
            }}
          />

          {/* Drawer */}
          <div className="w-[33vw] max-w-md h-full bg-background border-l border-border transform transition-transform duration-300 ease-in-out flex flex-col">
            {/* Header */}
            <div className="border-b border-border p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-foreground">
                  Reporting Settings
                </h2>
                <button
                  onClick={() => {
                    setPendingReportingSettings(reportingSettings);
                    setIsReportingSettingsOpen(false);
                  }}
                  className="text-muted-foreground hover:text-muted-foreground transition-colors"
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </div>

            {/* Content - Scrollable Area */}
            <div className="flex-1 overflow-y-auto">
              <div className="p-6 space-y-6">
                {/* Report Name Section */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor="reportName"
                      className="text-sm font-medium text-foreground"
                    >
                      Report Name
                    </Label>
                    <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">
                      <svg
                        className="w-3 h-3 text-blue-600 dark:text-blue-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                  </div>
                  <input
                    type="text"
                    id="reportName"
                    value={pendingReportingSettings.reportName}
                    onChange={(e) =>
                      setPendingReportingSettings((prev) => ({
                        ...prev,
                        reportName: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter report name"
                  />
                  <p className="text-xs text-muted-foreground">
                    This will be displayed as the main title of your report
                  </p>
                </div>

                {/* Subtitle Section */}
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor="subtitle"
                      className="text-sm font-medium text-foreground"
                    >
                      Subtitle
                    </Label>
                    <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center">
                      <svg
                        className="w-3 h-3 text-blue-600 dark:text-blue-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    </div>
                  </div>
                  <input
                    type="text"
                    id="subtitle"
                    value={pendingReportingSettings.subtitle}
                    onChange={(e) =>
                      setPendingReportingSettings((prev) => ({
                        ...prev,
                        subtitle: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter subtitle"
                  />
                  <p className="text-xs text-muted-foreground">
                    This appears below the main title as descriptive text
                  </p>
                </div>

                <Separator />

                {/* Conversation Section */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-foreground">
                    Conversation
                  </Label>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="allowComments"
                      checked={pendingReportingSettings.allowComments}
                      onCheckedChange={(checked) =>
                        setPendingReportingSettings((prev) => ({
                          ...prev,
                          allowComments: checked === true,
                        }))
                      }
                    />
                    <Label htmlFor="allowComments" className="text-sm">
                      Allow comments to be added to the online report
                    </Label>
                  </div>
                </div>

                <Separator />

                {/* Disclaimer Section */}
                <div className="space-y-3">
                  <Label className="text-sm font-medium text-foreground">
                    Disclaimer
                  </Label>
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="includeDisclaimer"
                      checked={pendingReportingSettings.includeDisclaimer}
                      onCheckedChange={(checked) =>
                        setPendingReportingSettings((prev) => ({
                          ...prev,
                          includeDisclaimer: checked === true,
                        }))
                      }
                    />
                    <Label htmlFor="includeDisclaimer" className="text-sm">
                      Include disclaimer statement
                    </Label>
                    <div className="w-5 h-5 bg-secondary rounded-full flex items-center justify-center">
                      <HelpCircle className="w-3 h-3 text-muted-foreground" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer with Apply/Cancel Buttons */}
            <div className="border-t border-border p-6">
              <div className="flex justify-end space-x-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setPendingReportingSettings(reportingSettings);
                    setIsReportingSettingsOpen(false);
                  }}
                  className="px-4 py-2"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    console.log("=== APPLYING CHANGES ===");
                    console.log(
                      "pendingReportingSettings:",
                      pendingReportingSettings
                    );
                    console.log("Current selectedPeriod:", selectedPeriod);

                    setReportingSettings(pendingReportingSettings);

                    // Update the report title and subtitle in the main report data
                    onContentChange(
                      "title",
                      pendingReportingSettings.reportName
                    );
                    onContentChange(
                      "subtitle",
                      pendingReportingSettings.subtitle
                    );

                    // Update the main period state
                    const periodUpdate = {
                      month: pendingReportingSettings.period.month,
                      year: pendingReportingSettings.period.year,
                      viewMode: pendingReportingSettings.period.viewMode,
                      activeQuarter:
                        pendingReportingSettings.period.activeQuarter,
                    };
                    console.log("Calling onPeriodChange with:", periodUpdate);
                    onPeriodChange(periodUpdate);
                    setIsReportingSettingsOpen(false);
                  }}
                  className="px-4 py-2 border-blue-300"
                >
                  Apply Changes
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
