import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { 
  generateForecast, 
  forecastCashFlow, 
  forecastBalanceSheet,
  ForecastMethod 
} from '@/app/dashboard/forecast/utils/forecastingEngine'

export async function POST(request: NextRequest) {
  try {
    const { 
      userId, 
      forecastMethod, 
      forecastPeriods = 6,
      statementType = 'all' // 'pnl', 'balance-sheet', 'cash-flow', 'all'
    }: {
      userId: string
      forecastMethod: ForecastMethod
      forecastPeriods?: number
      statementType?: string
    } = await request.json()

    if (!userId || !forecastMethod) {
      return NextResponse.json(
        { error: 'User ID and forecast method are required' },
        { status: 400 }
      )
    }

    // Authenticate the request
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Ensure the user can only access their own data
    if (user.id !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized to access this data' },
        { status: 403 }
      )
    }

    // Fetch historical financial data
    const { data: userData, error: fetchError } = await supabase
      .from('financial_data')
      .select('financial_data')
      .eq('user_id', userId)
      .single()

    if (fetchError || !userData?.financial_data) {
      return NextResponse.json(
        { error: 'No historical data found' },
        { status: 404 }
      )
    }

    const historicalData = userData.financial_data
    const results: any = {}

    // Generate forecasts based on statement type
    if (statementType === 'all' || statementType === 'pnl') {
      // Filter for P&L accounts (Income Statement)
      const pnlData: Record<string, any[]> = {}
      Object.entries(historicalData).forEach(([period, data]) => {
        pnlData[period] = data.filter((item: any) => 
          item.statement === 'Income Statement'
        )
      })
      
      results.pnl = generateForecast(pnlData, forecastMethod, forecastPeriods)
    }

    if (statementType === 'all' || statementType === 'balance-sheet') {
      // Filter for Balance Sheet accounts
      const balanceSheetData: Record<string, any[]> = {}
      Object.entries(historicalData).forEach(([period, data]) => {
        balanceSheetData[period] = data.filter((item: any) => 
          item.statement === 'Balance Sheet'
        )
      })
      
      results.balanceSheet = generateForecast(balanceSheetData, forecastMethod, forecastPeriods)
    }

    if (statementType === 'all' || statementType === 'cash-flow') {
      // For cash flow, we need both P&L and Balance Sheet data
      const pnlData: Record<string, any[]> = {}
      const balanceSheetData: Record<string, any[]> = {}
      
      Object.entries(historicalData).forEach(([period, data]) => {
        pnlData[period] = data.filter((item: any) => 
          item.statement === 'Income Statement'
        )
        balanceSheetData[period] = data.filter((item: any) => 
          item.statement === 'Balance Sheet'
        )
      })
      
      const pnlForecasts = generateForecast(pnlData, forecastMethod, forecastPeriods)
      const balanceSheetForecasts = generateForecast(balanceSheetData, forecastMethod, forecastPeriods)
      
      results.cashFlow = forecastCashFlow(pnlForecasts, balanceSheetForecasts, forecastPeriods)
    }

    // If generating all statements, also update Balance Sheet with P&L data
    if (statementType === 'all' && results.pnl && results.balanceSheet) {
      results.balanceSheet = forecastBalanceSheet(
        results.pnl, 
        results.balanceSheet, 
        forecastPeriods
      )
    }

    // Save the generated forecasts
    const forecastData = {
      entries: [
        ...(results.pnl || []),
        ...(results.balanceSheet || []),
        ...(results.cashFlow || [])
      ],
      forecastPeriods: Array.from({ length: forecastPeriods }, (_, i) => `period-${i + 1}`),
      lastUpdated: new Date().toISOString(),
      method: forecastMethod.type
    }

    // Try to save to the new forecasted_financial_data table first
    // First, deactivate any existing active forecasts for this user
    const { error: deactivateError } = await supabase
      .from('forecasted_financial_data')
      .update({ is_active: false })
      .eq('user_id', userId)
      .eq('is_active', true)
    
    if (deactivateError) {
      console.error('Error deactivating existing forecasts:', deactivateError)
    }
    
    const { data: newForecastData, error: saveError } = await supabase
      .from('forecasted_financial_data')
      .insert({
        user_id: userId,
        company_name: 'Default Company',
        forecast_name: `Generated Forecast - ${forecastMethod.type}`,
        forecast_description: `Forecast generated using ${forecastMethod.type} method`,
        forecast_method: forecastMethod.type,
        forecast_parameters: forecastMethod.parameters || {},
        historical_start_date: '2024-01-01',
        historical_end_date: '2024-03-31',
        forecast_start_date: '2024-04-01',
        forecast_end_date: '2024-09-30',
        forecast_periods: forecastPeriods,
        statement_types: [statementType],
        forecasted_data: forecastData,
        confidence_scores: null,
        is_active: true,
        accuracy_score: null,
        last_accuracy_check: null
      })
      .select()
      .single()

    if (saveError) {
      console.error('Error saving to new table:', saveError)
      
      // If it's a unique constraint violation, try to deactivate again and retry
      if (saveError.code === '23505') {
        console.log('Unique constraint violation detected, retrying with deactivation...')
        
        // Force deactivate all forecasts for this user
        const { error: forceDeactivateError } = await supabase
          .from('forecasted_financial_data')
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq('user_id', userId)
        
        if (forceDeactivateError) {
          console.error('Error force deactivating forecasts:', forceDeactivateError)
        }
        
        // Wait a bit more and try again
        await new Promise(resolve => setTimeout(resolve, 200))
        
        const { data: retryData, error: retryError } = await supabase
          .from('forecasted_financial_data')
          .insert({
            user_id: userId,
            company_name: 'Default Company',
            forecast_name: `Generated Forecast - ${forecastMethod.type}`,
            forecast_description: `Forecast generated using ${forecastMethod.type} method`,
            forecast_method: forecastMethod.type,
            forecast_parameters: forecastMethod.parameters || {},
            historical_start_date: '2024-01-01',
            historical_end_date: '2024-03-31',
            forecast_start_date: '2024-04-01',
            forecast_end_date: '2024-09-30',
            forecast_periods: forecastPeriods,
            statement_types: [statementType],
            forecasted_data: forecastData,
            confidence_scores: null,
            is_active: true,
            accuracy_score: null,
            last_accuracy_check: null
          })
          .select()
          .single()
        
        if (retryError) {
          console.error('Error on retry:', retryError)
          // Don't fail the request if save fails, just return the generated data
        } else {
          console.log('Successfully saved forecast data on retry')
        }
      } else {
        console.error('Non-constraint error saving forecast data:', saveError)
        // Don't fail the request if save fails, just return the generated data
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        forecasts: results,
        summary: {
          pnlAccounts: results.pnl?.length || 0,
          balanceSheetAccounts: results.balanceSheet?.length || 0,
          cashFlowAccounts: results.cashFlow?.length || 0,
          totalAccounts: forecastData.entries.length,
          forecastPeriods,
          method: forecastMethod.type
        }
      }
    })

  } catch (error: any) {
    console.error('Error generating forecast:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Internal server error'
      },
      { status: 500 }
    )
  }
}

// GET: Retrieve generated forecasts
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const userId = searchParams.get('userId')
    const statementType = searchParams.get('type') || 'all'
    
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Authenticate the request
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    if (user.id !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized to access this data' },
        { status: 403 }
      )
    }

    // Get forecast data from the forecasted_financial_data table
    const { data: forecastData, error: forecastError } = await supabase
      .from('forecasted_financial_data')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (forecastData && forecastData.forecasted_data) {
      const data = forecastData.forecasted_data
      const results: any = {}

      // Filter by statement type
      if (statementType === 'all' || statementType === 'pnl') {
        results.pnl = data.entries.filter((entry: any) => 
          ['Revenue', 'Cost of Goods Sold', 'Operating Expenses', 'Other Income', 'Other Expenses', 'Tax Expenses'].includes(entry.category)
        )
      }

      if (statementType === 'all' || statementType === 'balance-sheet') {
        results.balanceSheet = data.entries.filter((entry: any) => 
          ['Cash & Cash Equivalents', 'Accounts Receivable', 'Inventory', 'Other Current Assets', 'Fixed Assets', 'Accounts Payable', 'Credit Cards', 'Short Term Debt', 'Other Current Liabilities', 'Long Term Debt', 'Equity'].includes(entry.category)
        )
      }

      if (statementType === 'all' || statementType === 'cash-flow') {
        results.cashFlow = data.entries.filter((entry: any) => 
          ['Operating Activities', 'Investing Activities', 'Financing Activities'].includes(entry.category)
        )
      }

      return NextResponse.json({
        success: true,
        data: {
          forecasts: results,
          summary: {
            pnlAccounts: results.pnl?.length || 0,
            balanceSheetAccounts: results.balanceSheet?.length || 0,
            cashFlowAccounts: results.cashFlow?.length || 0,
            totalAccounts: data.entries.length,
            forecastPeriods: data.forecastPeriods?.length || 0,
            method: data.method?.type || forecastData.forecast_method || 'unknown',
            lastUpdated: data.lastUpdated || forecastData.created_at
          }
        }
      })
    }

    // If no forecast data exists, return empty data
    return NextResponse.json({
      success: true,
      data: {
        forecasts: {},
        summary: {
          pnlAccounts: 0,
          balanceSheetAccounts: 0,
          cashFlowAccounts: 0,
          totalAccounts: 0,
          forecastPeriods: 0,
          method: 'none'
        }
      }
    })

  } catch (error: any) {
    console.error('Error fetching forecast data:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Internal server error'
      },
      { status: 500 }
    )
  }
} 