import React, { useState, useEffect, useCallback } from 'react'
import { cn } from '@/lib/utils'
import { getValidDateConstraints, validateSelectedPeriod, type SelectedPeriod } from '../utils/financialDataService'

export type ViewMode = "monthly" | "quarterly" | "yearly"

export interface DatePickerProps {
  isOpen: boolean
  onClose: () => void
  viewMode: ViewMode
  onViewModeChange: (mode: ViewMode) => void
  month: string
  year: string
  endMonth: string
  activeQuarter: 1 | 2 | 3 | 4
  onMonthChange: (month: string) => void
  onYearChange: (year: string) => void
  onEndMonthChange: (endMonth: string) => void
  onQuarterChange: (quarter: 1 | 2 | 3 | 4) => void
  onSave: () => void
  startDate?: string | null
  endDate?: string | null
  position?: 'center' | 'left' | 'right'
  className?: string
}

export default function DatePicker({
  isOpen,
  onClose,
  viewMode,
  onViewModeChange,
  month,
  year,
  endMonth,
  activeQuarter,
  onMonthChange,
  onYearChange,
  onEndMonthChange,
  onQuarterChange,
  onSave,
  startDate,
  endDate,
  position = 'center',
  className
}: DatePickerProps) {
  const currentDate = new Date()
  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth() + 1
  
  // Memoize validation constraints to prevent infinite re-renders
  const constraints = React.useMemo(() => getValidDateConstraints(), [])
  const [availableYears, setAvailableYears] = useState<number[]>([])

  // Helper to check if a period is valid
  const isPeriodValid = useCallback((period: Partial<SelectedPeriod>) => {
    const testPeriod: SelectedPeriod = {
      viewMode,
      month,
      year,
      endMonth,
      activeQuarter,
      ...period
    }
    return validateSelectedPeriod(testPeriod).isValid
  }, [viewMode, month, year, endMonth, activeQuarter])

  // Helper to parse the date format from updateSourceMedia
  const parseDateString = (dateString: string) => {
    if (!dateString) return null

    const [month, year] = dateString.split("-")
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
    }

    return {
      month: monthMap[month.toLowerCase()],
      year: year,
    }
  }

  // Generate available years based on constraints
  const generateAvailableYears = useCallback(() => {
    const years = []
    for (let year = constraints.minYear; year <= constraints.maxYear; year++) {
      years.push(year)
    }
    return years
  }, [constraints.minYear, constraints.maxYear])

  // Update available years when constraints change
  useEffect(() => {
    setAvailableYears(generateAvailableYears())
  }, [generateAvailableYears])

  // Check if a month is valid for selection
  const isMonthValid = useCallback(
    (monthNum: string, yearVal: string) => {
      const yearNumber = parseInt(yearVal)
      const monthNumber = parseInt(monthNum)
      
      // For current year, don't allow current or future months
      if (yearNumber === currentYear && monthNumber >= currentMonth) {
        return false
      }
      
      return isPeriodValid({ month: monthNum, year: yearVal })
    },
    [currentYear, currentMonth, isPeriodValid]
  )

  // Check if a quarter is valid for selection - updated logic
  const isQuarterValid = useCallback(
    (quarter: number, yearVal: string) => {
      const yearNumber = parseInt(yearVal)
      
      // For current year, check if ALL months in the quarter are in the past
      if (yearNumber === currentYear) {
        const quarterEndMonth = quarter * 3  // Q1: 3, Q2: 6, Q3: 9, Q4: 12
        
        // Quarter is only valid if its last month is before the current month
        if (quarterEndMonth >= currentMonth) {
          return false
        }
      }
      
      return isPeriodValid({ activeQuarter: quarter as 1 | 2 | 3 | 4, year: yearVal })
    },
    [currentYear, currentMonth, isPeriodValid]
  )

  // Check if an end month is valid for yearly view
  const isEndMonthValid = useCallback(
    (endMonthNum: string, yearVal: string) => {
      const yearNumber = parseInt(yearVal)
      const endMonthNumber = parseInt(endMonthNum)
      
      // For current year, don't allow end months that haven't passed
      if (yearNumber === currentYear && endMonthNumber >= currentMonth) {
        return false
      }
      
      return isPeriodValid({ endMonth: endMonthNum, year: yearVal })
    },
    [currentYear, currentMonth, isPeriodValid]
  )

  // Close date picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (isOpen && !target.closest(".date-picker-container")) {
        onClose()
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [isOpen, onClose])

  const getPositionClasses = () => {
    switch (position) {
      case 'left':
        return 'left-0'
      case 'right':
        return 'right-0'
      case 'center':
      default:
        return 'left-1/2 transform -translate-x-1/2'
    }
  }

  if (!isOpen) return null

  return (
    <div className={cn(
      "date-picker-container absolute top-full mt-2 bg-card dark:bg-card border border-border dark:border-border rounded-lg shadow-lg z-50 flex flex-col w-[380px]",
      getPositionClasses(),
      className
    )}>
      {/* View toggle */}
      <div className="flex border-b border-border">
        <button
          className={cn(
            "flex-1 py-2 text-sm font-medium transition-colors duration-200",
            viewMode === "monthly"
              ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-b-2 border-blue-500"
              : "hover:bg-muted dark:hover:bg-muted text-muted-foreground hover:text-foreground"
          )}
          onClick={() => onViewModeChange("monthly")}
        >
          Monthly View
        </button>
        <button
          className={cn(
            "flex-1 py-2 text-sm font-medium transition-colors duration-200",
            viewMode === "quarterly"
              ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-b-2 border-blue-500"
              : "hover:bg-muted dark:hover:bg-muted text-muted-foreground hover:text-foreground"
          )}
          onClick={() => onViewModeChange("quarterly")}
        >
          Quarterly View
        </button>
        <button
          className={cn(
            "flex-1 py-2 text-sm font-medium transition-colors duration-200",
            viewMode === "yearly"
              ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border-b-2 border-blue-500"
              : "hover:bg-muted dark:hover:bg-muted text-muted-foreground hover:text-foreground"
          )}
          onClick={() => onViewModeChange("yearly")}
        >
          Yearly View
        </button>
      </div>

      {/* Selection area */}
      <div className="flex">
        {/* Year selection (left column) */}
        <div className="w-[35%] border-r border-border max-h-64 overflow-y-auto py-2">
          {availableYears.map((yearVal) => (
            <div
              key={yearVal}
              onClick={() => onYearChange(yearVal.toString())}
              className={cn(
                "py-2 px-3 cursor-pointer hover:bg-muted dark:hover:bg-muted flex items-center text-sm transition-colors duration-200",
                parseInt(year) === yearVal && "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 relative"
              )}
            >
              {parseInt(year) === yearVal && (
                <div className="absolute left-0 top-0 w-1 h-full bg-blue-500 dark:bg-blue-400"></div>
              )}
              <span>{yearVal}</span>
            </div>
          ))}
        </div>

        {/* Month/Quarter/Yearly selection (right column) */}
        <div className="w-[65%] p-2">
          {viewMode === "monthly" ? (
            <div>
              <div className="text-xs text-muted-foreground font-medium mb-2 text-center">
                Select month for the report
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[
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
                ].map((m) => {
                  const monthValid = isMonthValid(m.num, year)

                  return (
                    <div
                      key={m.num}
                      onClick={() => {
                        if (monthValid) {
                          onMonthChange(m.num)
                        }
                      }}
                      className={cn(
                        "py-2 text-center text-sm rounded transition-colors duration-200",
                        monthValid
                          ? "cursor-pointer hover:bg-muted dark:hover:bg-muted hover:text-foreground"
                          : "cursor-not-allowed opacity-40 bg-secondary dark:bg-secondary",
                        month === m.num
                          ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-700"
                          : monthValid
                          ? "text-foreground"
                          : ""
                      )}
                    >
                      {m.name}
                    </div>
                  )
                })}
              </div>
            </div>
          ) : viewMode === "quarterly" ? (
            <div>
              <div className="text-xs text-muted-foreground font-medium mb-2 text-center">
                Select quarter for the report
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[1, 2, 3, 4].map((q) => {
                  const quarterValid = isQuarterValid(q, year)

                  return (
                    <div
                      key={q}
                      onClick={() => {
                        if (quarterValid) {
                          onQuarterChange(q as 1 | 2 | 3 | 4)
                        }
                      }}
                      className={cn(
                        "py-3 px-3 text-center text-xs rounded min-h-[60px] flex flex-col justify-center transition-colors duration-200",
                        quarterValid
                          ? "cursor-pointer hover:bg-muted dark:hover:bg-muted hover:text-foreground"
                          : "cursor-not-allowed opacity-40 bg-secondary dark:bg-secondary",
                        activeQuarter === q
                          ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-700"
                          : quarterValid
                          ? "text-foreground"
                          : ""
                      )}
                    >
                      <span className="font-medium">Q{q}</span>
                      <span className="text-[10px] text-muted-foreground mt-1">
                        {q === 1 && "Jan-Mar"}
                        {q === 2 && "Apr-Jun"}
                        {q === 3 && "Jul-Sep"}
                        {q === 4 && "Oct-Dec"}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          ) : (
            // Yearly view
            <div>
              <div className="text-xs text-muted-foreground font-medium mb-2 text-center">
                Select ending month for yearly report
              </div>
              <div className="grid grid-cols-3 gap-1">
                {[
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
                ].map((m) => {
                  const endMonthValid = isEndMonthValid(m.num, year)

                  return (
                    <div
                      key={m.num}
                      onClick={() => {
                        if (endMonthValid) {
                          onEndMonthChange(m.num)
                        }
                      }}
                      className={cn(
                        "py-2 text-center text-sm rounded transition-colors duration-200",
                        endMonthValid
                          ? "cursor-pointer hover:bg-muted dark:hover:bg-muted hover:text-foreground"
                          : "cursor-not-allowed opacity-40 bg-secondary dark:bg-secondary",
                        endMonth === m.num
                          ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-700"
                          : endMonthValid
                          ? "text-foreground"
                          : ""
                      )}
                    >
                      {m.name}
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Save and Cancel buttons */}
      <div className="border-t border-border p-3 flex justify-end gap-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted dark:hover:bg-muted rounded transition-colors duration-200"
        >
          Cancel
        </button>
        <button
          onClick={() => {
            onSave()
            onClose()
          }}
          className="px-6 py-3 text-sm bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-700 text-white rounded font-medium transition-colors duration-200"
        >
          Apply Changes
        </button>
      </div>
    </div>
  )
} 