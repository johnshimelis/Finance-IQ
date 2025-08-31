"use client"

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { FileText, Building, Briefcase } from 'lucide-react'

interface BudgetTableProps {
  title: string
  type: 'accounts' | 'departments' | 'classes'
  data: Record<string, Record<string, number>>
  monthOrder: string[]
  selectedYear: string
}

export default function BudgetTable({
  title,
  type,
  data,
  monthOrder,
  selectedYear
}: BudgetTableProps) {
  const getIcon = () => {
    switch (type) {
      case 'accounts':
        return <FileText className="w-5 h-5 text-[#0074C7]" />
      case 'departments':
        return <Building className="w-5 h-5 text-[#0074C7]" />
      case 'classes':
        return <Briefcase className="w-5 h-5 text-[#0074C7]" />
      default:
        return <FileText className="w-5 h-5 text-[#0074C7]" />
    }
  }

  const getHeaderLabel = () => {
    switch (type) {
      case 'accounts':
        return 'ACCOUNT'
      case 'departments':
        return 'DEPARTMENT'
      case 'classes':
        return 'CLASS'
      default:
        return 'ITEM'
    }
  }

  return (
    <Card className="border-[#0074C7]/20">
      <CardHeader className="bg-[#0074C7]/5 p-4 sm:p-6">
        <CardTitle className="text-[#081D40] flex items-center gap-2 text-lg sm:text-xl">
          {getIcon()}
          {title} - {selectedYear}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <div className="min-w-full">
            <table className="w-full text-sm border-collapse table-fixed" style={{ minWidth: '1400px' }}>
              <thead>
                <tr className="bg-secondary">
                  <th className="text-left p-3 font-semibold sticky left-0 bg-secondary border border-border w-80">
                    {getHeaderLabel()}
                  </th>
                  {monthOrder.map(month => (
                    <th key={month} className="text-center p-3 font-semibold border border-border w-24">
                      <div className="truncate">{month}</div>
                    </th>
                  ))}
                  <th className="text-center p-3 font-semibold border border-border w-32 bg-blue-50 dark:bg-blue-900/20">
                    <div className="truncate font-bold">TOTAL</div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {Object.keys(data)
                  .sort()
                  .map((item, index) => {
                    const itemData = data[item]
                    const itemTotal = Object.values(itemData).reduce((sum, amount) => sum + amount, 0)
                    
                    return (
                      <tr key={item} className={`${index % 2 === 0 ? 'bg-white' : 'bg-muted'} hover:bg-blue-50 dark:bg-blue-900/20`}>
                        <td className="p-3 text-left sticky left-0 bg-inherit border border-border font-medium w-80">
                          <div className="truncate pr-2" title={item}>
                            {item}
                          </div>
                        </td>
                        {monthOrder.map(month => (
                          <td key={month} className="p-2 text-center border border-border w-24">
                            <div className="truncate text-xs sm:text-sm">
                              {itemData[month] ? new Intl.NumberFormat('en-US', {
                                minimumFractionDigits: 0,
                                maximumFractionDigits: 0
                              }).format(itemData[month]) : '0'}
                            </div>
                          </td>
                        ))}
                        <td className="p-2 text-center border border-border font-semibold bg-blue-50 dark:bg-blue-900/20 w-32">
                          <div className="truncate text-xs sm:text-sm font-bold">
                            {new Intl.NumberFormat('en-US', {
                              minimumFractionDigits: 0,
                              maximumFractionDigits: 0
                            }).format(itemTotal)}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
              </tbody>
            </table>
          </div>
        </div>
        
        {Object.keys(data).length === 0 && (
          <div className="text-center py-8 sm:py-12">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-[#0074C7]/10 rounded-full flex items-center justify-center mx-auto mb-4">
              {getIcon()}
            </div>
            <h3 className="font-semibold text-[#081D40] mb-2 text-sm sm:text-base">No data available</h3>
            <p className="text-muted-foreground text-sm">No budget data found for the selected year.</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
} 