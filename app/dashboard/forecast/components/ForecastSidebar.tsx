"use client"

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  TrendingUp, 
  Calculator, 
  Target, 
  BarChart3,
  Zap,
  Settings,
  Info
} from 'lucide-react'




interface ForecastSidebarProps {
  selectedAccount?: {
    name: string
    type: string
    category: string
    lastValue: number
  }
  onApplyGrowthRate: (accountName: string, accountType: string, growthRate: number) => void
  onApplyStatisticalForecast: (accountName: string, accountType: string) => void
  onClose: () => void
  isSidebarExpanded?: boolean
}



export default function ForecastSidebar({ 
  selectedAccount, 
  onApplyGrowthRate, 
  onApplyStatisticalForecast,
  onClose,
  isSidebarExpanded = false
}: ForecastSidebarProps) {
  const [growthRate, setGrowthRate] = useState<number>(5)
  const [forecastMethod, setForecastMethod] = useState<'constant' | 'linear' | 'exponential'>('constant')
  const [periods, setPeriods] = useState<number>(6)
  const [isOpen, setIsOpen] = useState(false)



  // Animate in when component mounts
  useEffect(() => {
    setIsOpen(true)
  }, [])

  const handleClose = () => {
    setIsOpen(false)
    // Wait for animation to complete before calling onClose
    setTimeout(() => {
      onClose()
    }, 300)
  }

  const handleApplyGrowthRate = () => {
    if (selectedAccount) {
      onApplyGrowthRate(selectedAccount.name, selectedAccount.type, growthRate)
    }
  }



  const handleApplyStatistical = () => {
    if (selectedAccount) {
      onApplyStatisticalForecast(selectedAccount.name, selectedAccount.type)
    }
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(Math.abs(value))
  }
  return (
    <div className={`fixed top-16 w-80 bg-white border-r border-border h-[calc(100vh-4rem)] overflow-y-auto shadow-2xl z-[999999] transform transition-transform duration-300 ease-in-out ${
      isSidebarExpanded ? "left-56" : "left-16"
    }`} style={{ transform: isOpen ? 'translateX(0)' : 'translateX(-100%)' }}>
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Forecast Tools</h2>
          <Button variant="ghost" size="sm" onClick={handleClose}>
            ×
          </Button>
        </div>
        {selectedAccount && (
          <div className="mt-4">
            <Badge variant="outline" className="mb-2">{selectedAccount.category}</Badge>
            <h3 className="font-medium text-foreground">{selectedAccount.name}</h3>
            <p className="text-sm text-muted-foreground">
              Last value: {formatCurrency(selectedAccount.lastValue)}
            </p>
          </div>
        )}
      </div>

      {selectedAccount ? (
        <div className="p-6 space-y-6">
          <Tabs defaultValue="growth" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="growth">Growth Rate</TabsTrigger>
              <TabsTrigger value="statistical">Statistical</TabsTrigger>
            </TabsList>

            <TabsContent value="growth" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center">
                    <TrendingUp className="h-4 w-4 mr-2" />
                    Constant Growth Rate
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-foreground">
                      Growth Rate (%)
                    </label>
                    <Input
                      type="number"
                      value={growthRate}
                      onChange={(e) => setGrowthRate(parseFloat(e.target.value) || 0)}
                      className="mt-1"
                      placeholder="5"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Positive for growth, negative for decline
                    </p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground">
                      Forecast Periods
                    </label>
                    <Input
                      type="number"
                      value={periods}
                      onChange={(e) => setPeriods(parseInt(e.target.value) || 6)}
                      className="mt-1"
                      placeholder="6"
                    />
                  </div>
                  {/* Preview */}
                  <div className="bg-muted rounded-lg p-3">
                    <h4 className="text-sm font-medium text-foreground mb-2">Preview</h4>
                    <div className="space-y-1">
                      {Array.from({ length: Math.min(periods, 3) }, (_, i) => {
                        const projectedValue = selectedAccount.lastValue * Math.pow(1 + growthRate / 100, i + 1)
                        return (
                          <div key={i} className="flex justify-between text-xs">
                            <span>Month {i + 1}:</span>
                            <span>{formatCurrency(projectedValue)}</span>
                          </div>
                        )
                      })}
                      {periods > 3 && (
                        <div className="text-xs text-muted-foreground">
                          ... and {periods - 3} more periods
                        </div>
                      )}
                    </div>
                  </div>

                  <Button onClick={handleApplyGrowthRate} className="w-full">
                    Apply Growth Rate
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent  value="statistical" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center">
                    <BarChart3 className="h-4 w-4 mr-2" />
                    Statistical Forecasting
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-foreground">
                      Method
                    </label>
                    <Select value={forecastMethod} onValueChange={(value: any) => setForecastMethod(value)}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="constant">Moving Average</SelectItem>
                        <SelectItem value="linear">Linear Trend</SelectItem>
                        <SelectItem value="exponential">Exponential Smoothing</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="bg-[#0074C7]/10 rounded-lg p-3">
                    <div className="flex items-start">
                      <Info className="h-4 w-4 text-[#0074C7] mt-0.5 mr-2 flex-shrink-0" />
                      <div>
                        <p className="text-sm text-[#081D40] font-medium">
                          {forecastMethod === 'constant' && 'Moving Average'}
                          {forecastMethod === 'linear' && 'Linear Trend'}
                          {forecastMethod === 'exponential' && 'Exponential Smoothing'}
                        </p>
                        <p className="text-xs text-[#0074C7] mt-1">
                          {forecastMethod === 'constant' && 'Uses the average of recent periods'}
                          {forecastMethod === 'linear' && 'Identifies and projects linear trends'}
                          {forecastMethod === 'exponential' && 'Weighted average favoring recent data'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Button onClick={handleApplyStatistical} className="w-full" variant="outline">
                    <Calculator className="h-4 w-4 mr-2" />
                    Generate Statistical Forecast
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center">
                <Zap className="h-4 w-4 mr-2" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full justify-start"
                onClick={() => setGrowthRate(10)}
              >
                <Target className="h-4 w-4 mr-2" />
                10% Growth
              </Button>
              <Button
                variant="outline" 
                size="sm" 
                className="w-full justify-start"
                onClick={() => setGrowthRate(0)}
              >
                <Target className="h-4 w-4 mr-2" />
                Flat Forecast
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className="w-full justify-start"
                onClick={() => setGrowthRate(-5)}
              >
                <Target className="h-4 w-4 mr-2" />
                5% Decline
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="p-6 text-center">
          <div className="text-muted-foreground mb-4">
            <Calculator className="h-12 w-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-foreground mb-2">No Account Selected</h3>
          <p className="text-sm text-muted-foreground">
            Click on any account in the forecast table to access forecasting tools and apply growth rates or statistical models.
          </p>
        </div>
      )}
    </div>
  )
} 