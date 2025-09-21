import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { UserForecastSettings, CreateUserForecastSettings, UpdateUserForecastSettings } from '@/types/forecast-settings'

// GET - Fetch user's forecast settings
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Fetch user's forecast settings
    const { data: settings, error } = await supabase
      .from('user_forecast_settings')
      .select('*')
      .eq('user_id', user.id)
      .single()

    if (error) {
      if (error.code === 'PGRST116') {
        // No settings found, return default settings
        return NextResponse.json({
          success: true,
          data: {
            id: null,
            user_id: user.id,
            default_forecast_method: 'growth',
            default_statement_type: 'all',
            default_forecast_periods: 6,
            default_range_type: 'monthly',
            default_growth_rate: 5.00,
            default_moving_average_periods: 3,
            default_seasonality: 'monthly',
            default_fiscal_year: '2024/2025',
            default_fiscal_month: 'Jul',
            last_forecast_date: null,
            last_forecast_method: null,
            last_forecast_periods: null,
            last_forecast_statement_type: null,
            last_forecast_range_type: null,
            default_view_mode: 'monthly',
            default_start_period: 'May 2025',
            preferred_data_source: 'supabase',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        })
      }
      
      console.error('Error fetching forecast settings:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch forecast settings' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: settings
    })

  } catch (error) {
    console.error('Error in GET /api/user-forecast-settings:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Create new forecast settings
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body: CreateUserForecastSettings = await request.json()
    
    // Validate required fields
    if (!body.user_id || body.user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Invalid user ID' },
        { status: 400 }
      )
    }

    // Check if settings already exist
    const { data: existingSettings } = await supabase
      .from('user_forecast_settings')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (existingSettings) {
      return NextResponse.json(
        { success: false, error: 'Forecast settings already exist for this user. Use PUT to update.' },
        { status: 409 }
      )
    }

    // Create new settings
    const { data: settings, error } = await supabase
      .from('user_forecast_settings')
      .insert([body])
      .select()
      .single()

    if (error) {
      console.error('Error creating forecast settings:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to create forecast settings' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: settings
    }, { status: 201 })

  } catch (error) {
    console.error('Error in POST /api/user-forecast-settings:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// PUT - Update existing forecast settings
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body: UpdateUserForecastSettings = await request.json()
    
    // Validate required fields
    if (!body.user_id || body.user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: 'Invalid user ID' },
        { status: 400 }
      )
    }

    // Check if settings exist
    const { data: existingSettings } = await supabase
      .from('user_forecast_settings')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (!existingSettings) {
      // Create new settings if they don't exist
      const { data: settings, error } = await supabase
        .from('user_forecast_settings')
        .insert([body])
        .select()
        .single()

      if (error) {
        console.error('Error creating forecast settings:', error)
        return NextResponse.json(
          { success: false, error: 'Failed to create forecast settings' },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        data: settings
      })
    }

    // Update existing settings
    const { data: settings, error } = await supabase
      .from('user_forecast_settings')
      .update(body)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) {
      console.error('Error updating forecast settings:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to update forecast settings' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: settings
    })

  } catch (error) {
    console.error('Error in PUT /api/user-forecast-settings:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
} 