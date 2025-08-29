"use client"

import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Calendar, RotateCcw, Loader2 } from 'lucide-react'

interface BudgetFiltersProps {
  availableYears: string[]
  selectedYear: string
  selectedBudgetType: string
  loading: boolean
  onYearChange: (year: string) => void
  onBudgetTypeChange: (type: string) => void
  onRefresh: () => void
}

export default function BudgetFilters({
  availableYears,
  selectedYear,
  selectedBudgetType,
  loading,
  onYearChange,
  onBudgetTypeChange,
  onRefresh
}: BudgetFiltersProps) {
  if (availableYears.length === 0) return null

  return (
    <Card className="mb-6 border-[#0074C7]/20">
      <CardContent className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-[#0074C7]" />
            <span className="text-lg font-semibold text-[#081D40]">Financial Budget</span>
          </div>
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            {/* Year Dropdown */}
            <div className="flex flex-col gap-1 w-full sm:w-auto">
              <label className="text-xs font-medium text-[#081D40]/70">Year</label>
              <Select value={selectedYear || ''} onValueChange={onYearChange}>
                <SelectTrigger className="w-full sm:w-32 border-[#0074C7]/20 bg-white">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  {availableYears.map(year => (
                    <SelectItem key={year} value={year}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Budget Type Dropdown */}
            <div className="flex flex-col gap-1 w-full sm:w-auto">
              <label className="text-xs font-medium text-[#081D40]/70">View By</label>
              <Select value={selectedBudgetType} onValueChange={onBudgetTypeChange}>
                <SelectTrigger className="w-full sm:w-40 border-[#0074C7]/20 bg-white">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent className="bg-white">
                  <SelectItem value="accounts">By Account</SelectItem>
                  <SelectItem value="departments">By Department</SelectItem>
                  <SelectItem value="timeline">By Class</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Refresh Button */}
            <div className="flex flex-col gap-1 w-full sm:w-auto">
              <label className="text-xs font-medium text-[#081D40]/70">Actions</label>
              <Button 
                onClick={onRefresh} 
                disabled={loading}
                className="flex items-center gap-2 bg-[#0074C7] hover:bg-[#081D40] text-white border-[#0074C7]/20 w-full sm:w-auto"
                size="sm"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RotateCcw className="w-4 h-4" />}
                {loading ? 'Refreshing...' : 'Refresh'}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
} 