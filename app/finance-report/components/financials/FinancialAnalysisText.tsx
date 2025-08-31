import React from 'react'

interface FinancialAnalysisTextProps {
  title?: string
  children: React.ReactNode
}

export default function FinancialAnalysisText({ 
  title,
  children 
}: FinancialAnalysisTextProps) {
  return (
    <div className="py-3 space-y-2">
      {title && <h3 className="text-lg font-semibold text-foreground">{title}</h3>}
      <div className="text-muted-foreground text-base">
        {children}
      </div>
    </div>
  )
} 