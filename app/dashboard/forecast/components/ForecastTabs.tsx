import React from 'react'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { ChevronDown } from 'lucide-react'
import RangeTypeDropdown from './RangeTypeDropdown'
import FiscalRangePicker from './FiscalRangePicker'
import ProfitLossTable from './ProfitLossTable'
import BalanceSheetTable from './BalanceSheetTable'
import CashFlowTable from './CashFlowTable'

interface ForecastTabsProps {
  activeTab: string
  setActiveTab: (tab: 'profit-loss' | 'balance-sheet' | 'cash-flow') => void
  rangeType: 'monthly' | 'quarterly' | 'yearly'
  setRangeType: (type: 'monthly' | 'quarterly' | 'yearly') => void
  handleRangeTypeChange: (type: 'monthly' | 'quarterly' | 'yearly') => void
  isFiscalRangePickerOpen: boolean
  setIsFiscalRangePickerOpen: (open: boolean) => void
  selectedFiscalYear: string
  selectedFiscalMonth: string
  handleFiscalDateSelect: (year: string, month: string) => void
  // Table props
  buildIncomeStatementStructure: any
  buildBalanceSheetStructure: any
  allPeriods: string[]
  historicalPeriods: string[]
  filteredPeriods: any // New prop for filtered/aggregated periods
  isLoading: boolean
  dataError: string | null
  hasFinancialData: boolean
  updateForecastValue: (accountName: string, accountType: string, period: string, value: number) => void
  handleCellDrawerOpen: (cellData: any) => void
  accountsData: any[]
  allFinancialData: any
  forecastData: any
}

export default function ForecastTabs({
  activeTab,
  setActiveTab,
  rangeType,
  setRangeType,
  handleRangeTypeChange,
  isFiscalRangePickerOpen,
  setIsFiscalRangePickerOpen,
  selectedFiscalYear,
  selectedFiscalMonth,
  handleFiscalDateSelect,
  buildIncomeStatementStructure,
  buildBalanceSheetStructure,
  allPeriods,
  historicalPeriods,
  filteredPeriods,
  isLoading,
  dataError,
  hasFinancialData,
  updateForecastValue,
  handleCellDrawerOpen,
  accountsData,
  allFinancialData,
  forecastData
}: ForecastTabsProps) {
  return (
    <div className="sticky top-[120px] z-20 bg-white border-b border-border px-8 py-4">
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as 'profit-loss' | 'balance-sheet' | 'cash-flow')} className="w-full h-full flex flex-col">
        <div className="flex items-center justify-between flex-shrink-0">
          <TabsList className="bg-secondary p-1 rounded-lg">
            <TabsTrigger 
              value="profit-loss" 
              className="text-sm font-medium px-4 py-2 rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Profit & Loss
            </TabsTrigger>
            <TabsTrigger 
              value="balance-sheet" 
              className="text-sm font-medium px-4 py-2 rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Balance Sheet
            </TabsTrigger>
            <TabsTrigger 
              value="cash-flow" 
              className="text-sm font-medium px-4 py-2 rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm"
            >
              Cash Flow
            </TabsTrigger>
          </TabsList>

          {/* Range Controls */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>Showing</span>
            <RangeTypeDropdown 
              value={rangeType} 
              onValueChange={handleRangeTypeChange} 
            />
            <span>rolling from</span>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsFiscalRangePickerOpen(!isFiscalRangePickerOpen)}
                className="action action-link action-link--dashed smart-text-button flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground px-2 py-1 rounded border-border hover:border-gray-400 transition-colors"
              >
                {selectedFiscalMonth} {selectedFiscalYear.split('/')[1]}
                <ChevronDown className="h-3 w-3" />
              </button>
              <FiscalRangePicker
                isOpen={isFiscalRangePickerOpen}
                onClose={() => setIsFiscalRangePickerOpen(false)}
                onDateSelect={handleFiscalDateSelect}
                selectedYear={selectedFiscalYear}
                selectedMonth={selectedFiscalMonth}
              />
            </div>
          </div>
        </div>




        {/* Content Area - No overflow here */}
        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
          <TabsContent value="profit-loss" className="h-full flex flex-col" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div className="h-full flex flex-col" style={{ height: '100%', minHeight: '500px' }}>
              <ProfitLossTable 
                buildIncomeStatementStructure={buildIncomeStatementStructure}
                allPeriods={filteredPeriods?.periods || allPeriods}
                historicalPeriods={historicalPeriods}
                isLoading={isLoading}
                dataError={dataError}
                hasFinancialData={hasFinancialData}
                onUpdateForecastValue={updateForecastValue}
                onCellDrawerOpen={handleCellDrawerOpen}
                accountsData={accountsData}
                aggregationType={filteredPeriods?.aggregationType || 'monthly'}
              />
            </div>
          </TabsContent>

          <TabsContent value="balance-sheet" className="h-full flex flex-col" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div className="h-full flex flex-col" style={{ height: '100%', minHeight: '500px' }}>
              <BalanceSheetTable 
                buildBalanceSheetStructure={buildBalanceSheetStructure}
                allPeriods={filteredPeriods?.periods || allPeriods}
                historicalPeriods={historicalPeriods}
                isLoading={isLoading}
                dataError={dataError}
                hasFinancialData={hasFinancialData}
                onUpdateForecastValue={updateForecastValue}
                onCellDrawerOpen={handleCellDrawerOpen}
                accountsData={accountsData}
                aggregationType={filteredPeriods?.aggregationType || 'monthly'}
              />
            </div>
          </TabsContent>




          <TabsContent value="cash-flow" className="h-full flex flex-col" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <div className="h-full flex flex-col" style={{ height: '100%', minHeight: '500px' }}>
              {/* Debug logging for CashFlowTable props */}
              {(() => {
                const propsData = {
                  buildIncomeStatementStructure: buildIncomeStatementStructure,
                  buildBalanceSheetStructure: buildBalanceSheetStructure,
                  allPeriods: filteredPeriods?.periods || allPeriods,
                  historicalPeriods: historicalPeriods,
                  hasFinancialData: hasFinancialData,
                  accountsDataLength: accountsData?.length,
                  forecastDataEntriesLength: forecastData.entries?.length,
                  sampleForecastDataEntries: forecastData.entries?.slice(0, 3)
                }
                console.log('\n🔍 ===== CASH FLOW TABLE PROPS FROM MAIN FORECAST PAGE =====', propsData)
                return null
              })()}
              <CashFlowTable 
                buildIncomeStatementStructure={buildIncomeStatementStructure}
                buildBalanceSheetStructure={buildBalanceSheetStructure}
                allPeriods={filteredPeriods?.periods || allPeriods}
                historicalPeriods={historicalPeriods}
                isLoading={isLoading}
                dataError={dataError}
                hasFinancialData={hasFinancialData}
                onCellDrawerOpen={handleCellDrawerOpen}
                accountsData={accountsData}
                allFinancialData={allFinancialData}
                aggregationType={filteredPeriods?.aggregationType || 'monthly'}
              />
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
} 