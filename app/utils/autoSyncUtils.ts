import { toast } from "sonner";
import { storeFinancialData } from "@/app/lib/actions/financial-data";
import { syncAllTablesData } from "./tablesSyncUtils";

// Utility functions for automatic data syncing
export const generateLast3MonthsRange = () => {
  const currentDate = new Date();
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();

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

  // Calculate 3 months ago
  let startMonth = currentMonth - 2;
  let startYear = currentYear;

  if (startMonth < 0) {
    startMonth += 12;
    startYear -= 1;
  }

  const endMonth = months[currentMonth];
  const endYear = currentYear;
  const startMonthName = months[startMonth];

  return {
    startDate: `${startMonthName}-${startYear}`,
    endDate: `${endMonth}-${endYear}`,
    dateRange: `${
      startMonthName.charAt(0).toUpperCase() + startMonthName.slice(1)
    } ${startYear} - ${
      endMonth.charAt(0).toUpperCase() + endMonth.slice(1)
    } ${endYear}`,
  };
};

export const generateMonthsInRange = (startDate: string, endDate: string) => {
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
};

export const getFinancialQuery = (month: string, year: string) => {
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
  const lastDay = new Date(parseInt(year), parseInt(monthNumber), 0).getDate();
  const endDate = `${monthNumber}/${lastDay}/${year}`;

  return `
SELECT
        a.id AS account_id,
        CASE
                WHEN tal.accounttype IN (
                        'Bank',
                        'Accounts Receivable',
                        'Other Asset',
                        'Other Current Asset',
                        'Fixed Asset',
                        'Deferred Expense',
                        'Accounts Payable',
                        'Other Current Liability',
                        'Deferred Revenue',
                        'Equity',
                        'Non Posting'
                ) THEN 'Balance Sheet'
                WHEN tal.accounttype IN (
                        'Income',
                        'COGS',
                        'Expense',
                        'Other Expense',
                        'Other Income'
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
                                'Other Income',
                                'Accounts Payable',
                                'Credit Card',
                                'Other Current Liability',
                                'Long Term Liability',
                                'Deferred Revenue'
                        ) THEN -1 * tal.amount * CASE
                                WHEN s.currency = ps.currency THEN 1
                                ELSE cr.exchangerate
                        END
                        ELSE tal.amount * CASE
                                WHEN s.currency = ps.currency THEN 1
                                ELSE cr.exchangerate
                        END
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
                                'Income',
                                'COGS',
                                'Expense',
                                'Other Expense',
                                'Other Income'
                        )
                        AND ap.startdate >= TO_DATE('${startDate}', 'MM/DD/YYYY')
                        AND ap.enddate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
                )
                OR (
                        tal.accounttype NOT IN (
                                'Income',
                                'COGS',
                                'Expense',
                                'Other Expense',
                                'Other Income'
                        )
                        AND ap.startdate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
                )
        )
GROUP BY
        a.id,
        a.acctnumber,
        tal.accounttype,
        CASE
                WHEN tal.accounttype IN (
                        'Bank',
                        'Accounts Receivable',
                        'Other Asset',
                        'Other Current Asset',
                        'Fixed Asset',
                        'Deferred Expense',
                        'Accounts Payable',
                        'Other Current Liability',
                        'Deferred Revenue',
                        'Equity',
                        'Non Posting'
                ) THEN 'Balance Sheet'
                WHEN tal.accounttype IN (
                        'Income',
                        'COGS',
                        'Expense',
                        'Other Expense',
                        'Other Income'
                ) THEN 'Income Statement'
                ELSE 'Balance Sheet'
        END,
        CASE
                WHEN INSTR(a.acctname, ':') > 0 THEN SUBSTR(a.acctname, INSTR(a.acctname, ':') + 2)
                ELSE a.acctname
        END,
        cl.name,
        d.name,
        s.name,
        l.name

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
                                'Other Income',
                                'Accounts Payable',
                                'Credit Card',
                                'Other Current Liability',
                                'Long Term Liability',
                                'Deferred Revenue'
                        ) THEN -1 * tal.amount * CASE
                                WHEN s.currency = ps.currency THEN 1
                                ELSE cr.exchangerate
                        END
                        ELSE tal.amount * CASE
                                WHEN s.currency = ps.currency THEN 1
                                ELSE cr.exchangerate
                        END
                END
        ) AS balance,
        COALESCE(cl.name, '(No Class)') AS class_name,
        COALESCE(d.name, '(No Department)') AS department_name,
        COALESCE(s.name, '(No Subsidiary)') AS subsidiary_name,
        COALESCE(l.name, '(No Location)') AS location_name
FROM
        transactionaccountingline tal
        JOIN transactionline tl ON tal.transactionline = tl.id
        AND tal.transaction = tl.transaction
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
                'Income',
                'COGS',
                'Expense',
                'Other Expense',
                'Other Income'
        )
        AND ap.startdate >= TO_DATE('${startDate}', 'MM/DD/YYYY')
        AND ap.enddate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
GROUP BY
        COALESCE(cl.name, '(No Class)'),
        COALESCE(d.name, '(No Department)'),
        COALESCE(s.name, '(No Subsidiary)'),
        COALESCE(l.name, '(No Location)')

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
                                'Other Income',
                                'Accounts Payable',
                                'Credit Card',
                                'Other Current Liability',
                                'Long Term Liability',
                                'Deferred Revenue'
                        ) THEN -1 * tal.amount * CASE
                                WHEN s.currency = ps.currency THEN 1
                                ELSE cr.exchangerate
                        END
                        ELSE tal.amount * CASE
                                WHEN s.currency = ps.currency THEN 1
                                ELSE cr.exchangerate
                        END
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
                                'Income',
                                'COGS',
                                'Expense',
                                'Other Expense',
                                'Other Income'
                        )
                        AND ap.startdate >= TO_DATE('${startDate}', 'MM/DD/YYYY')
                        AND ap.enddate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
                )
                OR (
                        tal.accounttype NOT IN (
                                'Income',
                                'COGS',
                                'Expense',
                                'Other Expense',
                                'Other Income'
                        )
                        AND ap.startdate <= TO_DATE('${endDate}', 'MM/DD/YYYY')
                )
        )
GROUP BY
        COALESCE(cl.name, '(No Class)'),
        COALESCE(d.name, '(No Department)'),
        COALESCE(s.name, '(No Subsidiary)'),
        COALESCE(l.name, '(No Location)')`;
};

export const formatDateString = (dateValue: string): string => {
  const [month, year] = dateValue.split("-");
  return `${month.charAt(0).toUpperCase() + month.slice(1)} ${year}`;
};

export const getDaySuffix = (day: number): string => {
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

export const getMonthName = (month: number): string => {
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

export const formatTime = (date: Date): string => {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const ampm = hours >= 12 ? "pm" : "am";
  const formattedHours = hours % 12 || 12;
  const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
  return `${formattedHours}:${formattedMinutes}${ampm}`;
};

export const storeInstanceData = async (
  userId: string,
  instanceId: string,
  companyName: string,
  dateRange: string,
  startDate: string,
  endDate: string,
  lastUpdated: string,
  financialData: Record<string, any[]>
) => {
  if (!instanceId) {
    throw new Error("No NetSuite instance selected");
  }

  if (!userId) {
    throw new Error("User ID is required for storing financial data");
  }

  const dataToStore = {
    userId,
    instanceId,
    companyName,
    dateRange,
    startDate,
    endDate,
    lastUpdated,
    financialData,
  };

  // Store in instance-specific table
  const result = await storeFinancialData(dataToStore);

  if (!result.success) {
    throw new Error("Failed to store instance-specific financial data");
  }

  return { success: true, data: dataToStore };
};

export const syncLast3MonthsData = async (
  userId: string,
  selectedInstance: any,
  fetchData: any,
  onProgress?: (progress: number, currentMonth?: string) => void,
  onComplete?: (success: boolean, message: string) => void
) => {
  try {
    // Generate last 3 months date range
    const { startDate, endDate, dateRange } = generateLast3MonthsRange();
    const months = generateMonthsInRange(startDate, endDate);
    const allMonthlyData: Record<string, any[]> = {};

    console.log(
      `Starting auto-sync for ${selectedInstance.netsuite_company}: ${dateRange}`
    );

    for (let i = 0; i < months.length; i++) {
      const monthYear = months[i];
      const [month, year] = monthYear.split("-");
      const progress = Math.round(((i + 1) / months.length) * 100);

      // Report progress
      onProgress?.(progress, formatDateString(monthYear));

      const query = getFinancialQuery(month, year);

      try {
        const response = await fetchData({
          url: `https://${selectedInstance.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
          method: "POST",
          body: { q: query },
          instanceId: selectedInstance.id,
        });

        const itemsOnly =
          response && response.data && response.data.items
            ? response.data.items
            : [];

        allMonthlyData[monthYear] = itemsOnly;

        // Add delay to avoid rate limiting
        await new Promise((resolve) => setTimeout(resolve, 300));
      } catch (err) {
        console.error(`Error fetching data for ${monthYear}:`, err);
      }
    }

    // Store the data
    if (Object.keys(allMonthlyData).length > 0) {
      const now = new Date();
      const lastUpdated = `Just now (${now.getDate()}${getDaySuffix(
        now.getDate()
      )} ${getMonthName(now.getMonth())} ${now.getFullYear()} ${formatTime(
        now
      )})`;

      await storeInstanceData(
        userId,
        selectedInstance.id,
        selectedInstance.netsuite_company,
        dateRange,
        startDate,
        endDate,
        lastUpdated,
        allMonthlyData
      );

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

      const successMessage = `Successfully synced last 3 months of data and Tables data for ${selectedInstance.netsuite_company}`;
      console.log(successMessage);
      onComplete?.(true, successMessage);
      return { success: true, message: successMessage, data: allMonthlyData };
    } else {
      const errorMessage = "No data was fetched during sync";
      console.error(errorMessage);
      onComplete?.(false, errorMessage);
      return { success: false, message: errorMessage };
    }
  } catch (error) {
    const errorMessage = `Auto-sync failed: ${
      error instanceof Error ? error.message : "Unknown error"
    }`;
    console.error(errorMessage);
    onComplete?.(false, errorMessage);
    return { success: false, message: errorMessage };
  }
};
