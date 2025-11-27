"use client"

import React, { useState, useRef, useEffect, useCallback } from 'react'
import { ChevronRight } from 'lucide-react'

interface FiscalRangePickerProps {
  isOpen: boolean
  onClose: () => void
  onDateSelect: (year: string, month: string) => void
  selectedYear?: string
  selectedMonth?: string
  daterange?: {
    startDate: string | null
    endDate: string | null
  }
}

export default function FiscalRangePicker({ 
  isOpen, 
  onClose, 
  onDateSelect, 
  selectedYear ,
  selectedMonth,
  daterange
}: FiscalRangePickerProps) {
  const pickerRef = useRef<HTMLDivElement>(null)
  const [hoveredYear, setHoveredYear] = useState<string | null>(null)

  // Debug: Log when component mounts/updates
  React.useEffect(() => {
    console.log('🔧 FiscalRangePicker: Component mounted/updated', { 
      isOpen, 
      selectedYear, 
      selectedMonth,
      hasOnDateSelectCallback: typeof onDateSelect === 'function'
    })
  }, [isOpen, selectedYear, selectedMonth, onDateSelect])

  // Close picker when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen, onClose])

  // Helper to parse the date format from daterange
  const parseDateString = useCallback((dateString: string) => {
    if (!dateString) return null
    
    const [month, year] = dateString.split('-')
    const monthMap: Record<string, string> = {
      'january': '01', 'february': '02', 'march': '03', 'april': '04',
      'may': '05', 'june': '06', 'july': '07', 'august': '08',
      'september': '09', 'october': '10', 'november': '11', 'december': '12'
    }
    
    return {
      month: monthMap[month.toLowerCase()],
      year: year
    }
  }, [])

  // Generate available years based on daterange
  const generateAvailableYears = useCallback(() => {
    if (!daterange?.startDate || !daterange?.endDate) {
      return ['2020/2021', '2021/2022', '2022/2023', '2023/2024', '2024/2025']
    }
    
    const start = parseDateString(daterange.startDate)
    const end = parseDateString(daterange.endDate)
    
    if (!start || !end) {
      return ['2020/2021', '2021/2022', '2022/2023', '2023/2024', '2024/2025']
    }
    
    const startYear = parseInt(start.year)
    const endYear = parseInt(end.year)
    
    const years = []
    for (let year = startYear; year <= endYear; year++) {
      years.push(`${year}/${year + 1}`)
    }    
    
    return years
  }, [daterange?.startDate, daterange?.endDate, parseDateString])

  // Check if a month is in range for a specific year
  const isMonthInRange = useCallback((monthIndex: number, yearVal: string) => {
    if (!daterange?.startDate || !daterange?.endDate) return true
    
    const start = parseDateString(daterange.startDate)
    const end = parseDateString(daterange.endDate)
    
    if (!start || !end) return true
    
    const startYear = parseInt(start.year)
    const endYear = parseInt(end.year)
    const yearStart = parseInt(yearVal.split('/')[0])
    
    // If year is outside range, all months are out of range
    if (yearStart < startYear || yearStart > endYear) return false
    
    // Convert month index to actual month number for comparison
    let monthNum: string
    if (monthIndex < 6) {
      // Jul, Aug, Sep, Oct, Nov, Dec (indices 0-5) → months 7-12
      monthNum = String(monthIndex + 7)
    } else {
      // Jan, Feb, Mar, Apr, May, Jun (indices 6-11) → months 1-6
      monthNum = String(monthIndex - 5)
    }
    
    // If it's the start year, check if month is >= start month
    if (yearStart === startYear) {
      return parseInt(monthNum) >= parseInt(start.month)
    }
    
    // If it's the end year, check if month is <= end month
    if (yearStart === endYear) {
      return parseInt(monthNum) <= parseInt(end.month)
    }
    
    // For years in between, all months are in range
    return true
  }, [daterange?.startDate, daterange?.endDate, parseDateString])

  const years = generateAvailableYears()
  const months = [
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
     'Apr', 'May', 'Jun'
  ]
  
  // Debug: Log the date range calculations
  React.useEffect(() => {
    if (isOpen && daterange?.startDate && daterange?.endDate) {
      console.log('🔧 FiscalRangePicker: Date range calculations', {
        daterange,
        years,
        selectedYear,
        selectedMonth,
        startDate: parseDateString(daterange.startDate),
        endDate: parseDateString(daterange.endDate)
      })
    }
  }, [isOpen, daterange, years, selectedYear, selectedMonth, parseDateString])
  
  const handleYearSelect = (year: string) => {
    console.log('FiscalRangePicker: Year selected:', year, 'Month:', selectedMonth)
    onDateSelect(year, selectedMonth || '')
  }

  const handleMonthSelect = (month: string) => {
    console.log('FiscalRangePicker: Month selected:', month, 'Year:', selectedYear)
    onDateSelect(selectedYear || '', month)
  }

  // Helper function to determine if arrow should be shown
  const shouldShowArrow = (year: string) => {
    return year === selectedYear || year === hoveredYear
  }

  if (!isOpen) return null

  return (
    <div className="absolute top-full right-0 mt-1 z-[9999]">
      <div 
        ref={pickerRef}
        className="fiscal-range-picker bg-card dark:bg-card border border-border rounded-md shadow-lg"
      >
        <div className="fiscal-range-picker__body flex">

          


          {/* Year Column */}
          <div className="fiscal-range-picker-column flex flex-col min-w-[120px] border-r border-border">
            <div className="fiscal-range-picker-column__header px-3 py-2 border-b border-border">
              <small className="text-xs text-muted-foreground font-medium">Select a year</small>
            </div>
            <div className="fiscal-range-picker-column__body flex-1">
              <ul className="action-list fiscal-range-picker-list">
                {years.map((year: string) => {
                  // Check if this year has any months within the date range
                  let isDisabled = false
                  
                  if (daterange?.startDate && daterange?.endDate) {
                    const yearStart = parseInt(year.split('/')[0])
                    const yearEnd = yearStart + 1
                    
                    // Check if any part of this fiscal year overlaps with the date range
                    const fiscalYearStart = new Date(yearStart, 6, 1) // July 1st of start year
                    const fiscalYearEnd = new Date(yearEnd, 5, 30)   // June 30th of end year
                    
                    const startDate = new Date(daterange.startDate)
                    const endDate = new Date(daterange.endDate)
                    
                    // Check if there's any overlap between fiscal year and date range
                    isDisabled = fiscalYearEnd < startDate || fiscalYearStart > endDate
                  }
                  
                  return (
                    <button
                      key={year}
                      type="button"
                      onClick={() => !isDisabled && handleYearSelect(year)}
                      disabled={isDisabled}
                      onMouseEnter={() => !isDisabled && setHoveredYear(year)}
                      onMouseLeave={() => setHoveredYear(null)}
                      className={`action action-list-item fiscal-range-picker-item w-full text-left px-3 py-2 text-sm transition-colors flex items-center justify-between ${
                        year === selectedYear && !isDisabled
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium' 
                          : isDisabled
                          ? 'text-muted-foreground dark:text-muted-foreground cursor-not-allowed'
                          : 'text-foreground hover:bg-muted'
                      }`}
                    >
                      <span>{year}</span>
                      {shouldShowArrow(year) && !isDisabled && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                    </button>
                  )
                })}
              </ul>
            </div>
          </div>
          {/* Month Column */}
          <div className="fiscal-range-picker-column flex flex-col min-w-[120px]">
            <div className="fiscal-range-picker-column__header px-3 py-2 border-b border-border">
              <small className="text-xs text-muted-foreground font-medium">Select a month</small>
            </div>
            <div className="fiscal-range-picker-column__body flex-1">
              <ul className="action-list fiscal-range-picker-grid grid grid-cols-3">
                {months.map((month, index) => {
                  // Check if month is within the date range
                  const isDisabled = !isMonthInRange(index, selectedYear || '')
                  
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => !isDisabled && handleMonthSelect(month)}
                      disabled={isDisabled}
                      className={`action action-list-item fiscal-range-picker-item w-full text-center px-2 py-2 text-sm transition-colors ${
                        month === selectedMonth && !isDisabled
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium'
                          : isDisabled
                          ? 'text-muted-foreground dark:text-muted-foreground cursor-not-allowed'
                          : 'text-foreground hover:bg-muted'
                      }`}
                    >
                      <span>{month}</span>
                    </button>
                  )
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
} 