"use client"

import React, { useState, useRef, useEffect } from 'react'
import { ChevronRight } from 'lucide-react'

interface FiscalRangePickerProps {
  isOpen: boolean
  onClose: () => void
  onDateSelect: (year: string, month: string) => void
  selectedYear?: string
  selectedMonth?: string
}
export default function FiscalRangePicker({ 
  isOpen, 
  onClose, 
  onDateSelect, 
  selectedYear = '2024/2025',
  selectedMonth = 'Jul'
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



  const years = ['2020/2021', '2021/2022', '2022/2023', '2023/2024', '2024/2025']
  const months = [
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'
  ]
  const handleYearSelect = (year: string) => {
    console.log('FiscalRangePicker: Year selected:', year, 'Month:', selectedMonth)
    onDateSelect(year, selectedMonth)
  }

  const handleMonthSelect = (month: string) => {
    console.log('FiscalRangePicker: Month selected:', month, 'Year:', selectedYear)
    onDateSelect(selectedYear, month)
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
        className="fiscal-range-picker bg-white border border-gray-200 rounded-md shadow-lg"
      >
        <div className="fiscal-range-picker__body flex">
          {/* Year Column */}
          <div className="fiscal-range-picker-column flex flex-col min-w-[120px] border-r border-gray-200">
            <div className="fiscal-range-picker-column__header px-3 py-2 border-b border-gray-200">
              <small className="text-xs text-gray-500 font-medium">Select a year</small>
            </div>
            <div className="fiscal-range-picker-column__body flex-1">
              <ul className="action-list fiscal-range-picker-list">
                {years.map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => handleYearSelect(year)}
                    onMouseEnter={() => setHoveredYear(year)}
                    onMouseLeave={() => setHoveredYear(null)}
                    className={`action action-list-item fiscal-range-picker-item w-full text-left px-3 py-2 text-sm hover:bg-gray-50 transition-colors flex items-center justify-between ${
                      year === selectedYear 
                        ? 'bg-blue-50 text-blue-600 font-medium' 
                        : 'text-gray-700'
                    }`}
                  >
                    <span>{year}</span>
                    {shouldShowArrow(year) && <ChevronRight className="h-3 w-3 text-gray-400" />}
                  </button>
                ))}
              </ul>
            </div>
          </div>
          {/* Month Column */}
          <div className="fiscal-range-picker-column flex flex-col min-w-[120px]">
            <div className="fiscal-range-picker-column__header px-3 py-2 border-b border-gray-200">
              <small className="text-xs text-gray-500 font-medium">Select a month</small>
            </div>
            <div className="fiscal-range-picker-column__body flex-1">
              <ul className="action-list fiscal-range-picker-grid grid grid-cols-3">
                {months.map((month, index) => {
                  // Disable months that are in the future relative to the selected year
                  const isDisabled = index >= 9 // Apr, May, Jun are disabled (indices 9, 10, 11)
                  return (
                    <button
                      key={month}
                      type="button"
                      onClick={() => !isDisabled && handleMonthSelect(month)}
                      disabled={isDisabled}
                      className={`action action-list-item fiscal-range-picker-item w-full text-center px-2 py-2 text-sm transition-colors ${
                        month === selectedMonth && !isDisabled
                          ? 'bg-blue-50 text-blue-600 font-medium'
                          : isDisabled
                          ? 'text-gray-300 cursor-not-allowed'
                          : 'text-gray-700 hover:bg-gray-50'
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