"use client"

import { Card, CardContent } from '@/components/ui/card'
import { DollarSign, Calendar } from 'lucide-react'

interface BudgetSummaryCardProps {
  title: string
  amount: number
  count: number
  countLabel: string
  bgColor?: string
}

export default function BudgetSummaryCard({
  title,
  amount,
  count,
  countLabel,
  bgColor = 'bg-[#0074C7]/5'
}: BudgetSummaryCardProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(amount)
  }

  // Calculate monthly average
  const monthlyAverage = amount / 12

  return (
    <Card className={`border-[#0074C7]/20 ${bgColor} mb-6`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-[#0074C7] rounded-lg flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-[#081D40] mb-1">{title}</h3>
              <p className="text-3xl font-bold text-[#081D40]">
                {formatCurrency(amount)}
              </p>
            </div>
          </div>

          <div className="text-right space-y-2">
            <div className="flex items-center gap-2 text-[#081D40]/70">
              <Calendar className="w-4 h-4" />
              <span className="text-sm">Monthly Avg: {formatCurrency(monthlyAverage)}</span>
            </div>
            <div className="text-sm text-[#081D40]/60">
              {count} {countLabel}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
} 