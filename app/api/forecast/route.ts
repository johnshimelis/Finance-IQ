import { getDemoFinancialData } from '@/app/lib/demoData'
import { useNetSuiteInstance } from '@/app/context/NetSuiteInstanceContext'
import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

interface ForecastEntry {
  accountName: string
  accountType: string
  category: string
  forecasted: Record<string, number>
  forecastMethod: 'manual' | 'growth' | 'statistical'
  growthRate?: number
}

interface ForecastData {
  entries: ForecastEntry[]
  forecastPeriods: string[]
  lastUpdated: string
}

// GET: Fetch forecast data for a user
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const userId = searchParams.get('userId')
    const {selectedInstance} = useNetSuiteInstance()
    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Handle demo instance
    if (selectedInstance?.id === 'demo-instance') {
      return NextResponse.json({
        success: true,
        data: getDemoFinancialData(),
        source: 'sample',
        message: 'Using demo data due demo instance selection'
      })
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



    
    
    // Get forecast data from the forecasted_financial_data table
    const { data: forecastData, error: forecastError } = await supabase
      .from('forecasted_financial_data')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
    
    if (forecastData) {
      // Return data from new table
      return NextResponse.json({
        success: true,
        data: forecastData.forecasted_data || {
          entries: [],
          forecastPeriods: [],
          lastUpdated: forecastData.created_at
        }
      })
    }
    
    // If no forecast data exists, return empty data
    return NextResponse.json({
      success: true,
      data: {
        entries: [],
        forecastPeriods: [],
        lastUpdated: new Date().toISOString()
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

// POST: Save forecast data for a user
export async function POST(request: NextRequest) {
  try {
    const { userId, forecastData }: { userId: string; forecastData: ForecastData } = await request.json()
    
    if (!userId || !forecastData) {
      return NextResponse.json(
        { error: 'User ID and forecast data are required' },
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
    
    // Ensure the user can only save their own data
    if (user.id !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized to save this data' },
        { status: 403 }
      )
    }
    
    // Add timestamp to forecast data
    const dataToSave = {
      ...forecastData,
      lastUpdated: new Date().toISOString()
    }
    
    // First, deactivate any existing active forecasts for this user
    // Use a more robust approach to ensure deactivation works
    const { error: deactivateError } = await supabase
      .from('forecasted_financial_data')
      .update({ is_active: false, updated_at: new Date().toISOString() })
      .eq('user_id', userId)
      .eq('is_active', true)
    
    if (deactivateError) {
      console.error('Error deactivating existing forecasts:', deactivateError)
      // Continue anyway, the insert might still work
    }
    
    // Add a longer delay to ensure the deactivation is processed
    await new Promise(resolve => setTimeout(resolve, 500))
    
    // Verify that no active forecasts exist for this user
    const { data: activeForecasts, error: checkError } = await supabase
      .from('forecasted_financial_data')
      .select('id')
      .eq('user_id', userId)
      .eq('is_active', true)
    
    if (checkError) {
      console.error('Error checking for active forecasts:', checkError)
    } else if (activeForecasts && activeForecasts.length > 0) {
      console.log('Found active forecasts, force deactivating...')
      // Force deactivate all forecasts for this user
      const { error: forceDeactivateError } = await supabase
        .from('forecasted_financial_data')
        .update({ is_active: false, updated_at: new Date().toISOString() })
        .eq('user_id', userId)
      
      if (forceDeactivateError) {
        console.error('Error force deactivating forecasts:', forceDeactivateError)
      }
      
      // Wait again after force deactivation
      await new Promise(resolve => setTimeout(resolve, 300))
    }
    
    // Try to save to the new forecasted_financial_data table using update-or-insert approach
    // Check if there's an existing forecast (any status) and update it to avoid unique conflicts
    const { data: existingForecast, error: checkExistingError } = await supabase
      .from('forecasted_financial_data')
      .select('id')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()
    
    if (checkExistingError && checkExistingError.code !== 'PGRST116') {
      console.error('Error checking for existing forecast:', checkExistingError)
    }
    
    let saveResult: any
    
    if (existingForecast) {
      // Update existing forecast
      console.log('Updating existing forecast:', existingForecast.id)
      const { data: updatedData, error: updateError } = await supabase
        .from('forecasted_financial_data')
        .update({
          company_name: 'Default Company',
          forecast_name: 'Generated Forecast',
          forecast_description: 'Forecast generated from the application',
          forecast_method: 'growth',
          forecast_parameters: {},
          historical_start_date: '2024-01-01',
          historical_end_date: '2024-03-31',
          forecast_start_date: '2024-04-01',
          forecast_end_date: '2024-09-30',
          forecast_periods: dataToSave.forecastPeriods?.length || 6,
          statement_types: ['all'],
          forecasted_data: dataToSave,
          confidence_scores: null,
          is_active: true,
          accuracy_score: null,
          last_accuracy_check: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingForecast.id)
        .select()
        .single()
      
      if (updateError) {
        console.error('Error updating existing forecast:', updateError)
        throw updateError
      }
      
      saveResult = { data: updatedData, error: null }
    } else {
      // Insert new forecast
      console.log('Inserting new forecast')
      const { data: newData, error: insertError } = await supabase
        .from('forecasted_financial_data')
        .insert({
          user_id: userId,
          company_name: 'Default Company',
          forecast_name: 'Generated Forecast',
          forecast_description: 'Forecast generated from the application',
          forecast_method: 'growth',
          forecast_parameters: {},
          historical_start_date: '2024-01-01',
          historical_end_date: '2024-03-31',
          forecast_start_date: '2024-04-01',
          forecast_end_date: '2024-09-30',
          forecast_periods: dataToSave.forecastPeriods?.length || 6,
          statement_types: ['all'],
          forecasted_data: dataToSave,
          confidence_scores: null,
          is_active: true,
          accuracy_score: null,
          last_accuracy_check: null
        })
        .select()
        .single()
      
      saveResult = { data: newData, error: insertError }
    }
    
    const { data: newForecastData, error: saveError } = saveResult
    
    if (saveError) {
      console.error('Error saving to new table:', saveError)
      
      // If it's a unique constraint violation, try a different approach
      if (saveError.code === '23505') {
        console.log('Unique constraint violation detected, trying alternative approach...')
        
        // Delete all existing forecasts for this user and create a new one
        const { error: deleteError } = await supabase
          .from('forecasted_financial_data')
          .delete()
          .eq('user_id', userId)
        
        if (deleteError) {
          console.error('Error deleting existing forecasts:', deleteError)
        }
        
        // Wait a bit and try again
        await new Promise(resolve => setTimeout(resolve, 200))
    



        const { data: retryData, error: retryError } = await supabase
          .from('forecasted_financial_data')
          .insert({
            user_id: userId,
            company_name: 'Default Company',
            forecast_name: 'Generated Forecast',
            forecast_description: 'Forecast generated from the application',
            forecast_method: 'growth',
            forecast_parameters: {},
            historical_start_date: '2024-01-01',
            historical_end_date: '2024-03-31',
            forecast_start_date: '2024-04-01',
            forecast_end_date: '2024-09-30',
            forecast_periods: dataToSave.forecastPeriods?.length || 6,
            statement_types: ['all'],
            forecasted_data: dataToSave,
            confidence_scores: null,
            is_active: true,
            accuracy_score: null,
            last_accuracy_check: null
          })
          .select()
          .single()

          
        
        if (retryError) {
          console.error('Error on retry:', retryError)
          throw new Error(`Failed to save forecast data after retry: ${retryError.message || ''}`)
        }
        
        return NextResponse.json({
          success: true,
          data: retryData,
          message: 'Forecast data saved successfully (retry)'
        })
      }
      
      // If it's not a constraint violation, throw the error
      throw saveError
    }
    
    return NextResponse.json({
      success: true,
      data: newForecastData,
      message: 'Forecast data saved successfully'
    })
  } catch (error: any) {
    console.error('Error saving forecast data:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Internal server error'
      },
      { status: 500 }
    )
  }
}

// DELETE: Clear forecast data for a user
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const userId = searchParams.get('userId')
    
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
    
    // Ensure the user can only delete their own data
    if (user.id !== userId) {
      return NextResponse.json(
        { error: 'Unauthorized to delete this data' },
        { status: 403 }
      )
    }
    
    // Deactivate all forecasts in the new table
    const { error: deactivateError } = await supabase
      .from('forecasted_financial_data')
      .update({ is_active: false })
      .eq('user_id', userId)
    
    if (deactivateError) {
      console.error('Error deactivating forecasts:', deactivateError)
      throw deactivateError
    }
    
    return NextResponse.json({
      success: true,
      message: 'Forecast data cleared successfully'
    })
  } catch (error: any) {
    console.error('Error clearing forecast data:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Internal server error'
      },
      { status: 500 }
    )
  }
}