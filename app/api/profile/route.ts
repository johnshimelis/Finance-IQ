import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET: Fetch user profile data
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the current authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    // Fetch user profile data
    const { data, error } = await supabase
      .from('userdata')
      .select('first_name, last_name, company_name, phone, updated_at')
      .eq('id', user.id)
      .single()
    
    // If no data found or table doesn't exist
    if (error) {
      if (error.code === 'PGRST116') { // Record not found
        return NextResponse.json({
          user: {
            id: user.id,
            email: user.email,
            first_name: '',
            last_name: '',
            company_name: '',
            phone: null
          },
          isNewProfile: true
        })
      }
      
      if (error.code === '42P01') { // Table doesn't exist
        return NextResponse.json(
          { error: "The userData table doesn't exist. Please run the SQL setup script." },
          { status: 500 }
        )
      }
      
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }
    
    // Return user data with email from auth
    return NextResponse.json({
      user: {
        ...data,
        id: user.id,
        email: user.email
      },
      isNewProfile: false
    })
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST: Update or create user profile
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the current authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    // Get request body
    const body = await request.json()
    const { first_name, last_name, company_name, phone } = body
    
    // Validate required fields
    if (!first_name || !last_name || !company_name) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }
    
    try {
      // Check if user profile already exists
      const { data: existingData, error: fetchError } = await supabase
        .from('userdata')
        .select('id')
        .eq('id', user.id)
        .single()
      
      // Handle database errors
      if (fetchError && fetchError.code !== 'PGRST116') {
        if (fetchError.code === '42P01') { // Table doesn't exist
          return NextResponse.json(
            { error: "The userData table doesn't exist. Please run the SQL setup script." },
            { status: 500 }
          )
        }
        throw fetchError
      }
      
      let result
      
      // If record doesn't exist, create it
      if (!existingData) {
        result = await supabase
          .from('userdata')
          .insert({
            id: user.id,
            email: user.email,
            first_name,
            last_name,
            company_name,
            phone,
            updated_at: new Date().toISOString()
          })
      } else {
        // Otherwise update existing record
        result = await supabase
          .from('userdata')
          .update({
            first_name,
            last_name,
            company_name,
            phone,
            updated_at: new Date().toISOString()
          })
          .eq('id', user.id)
      }
      
      if (result.error) {
        throw result.error
      }
      
      return NextResponse.json({ 
        success: true,
        message: existingData ? 'Profile updated' : 'Profile created'
      })
    } catch (error: any) {
      console.error('Error updating user profile:', error)
      return NextResponse.json(
        { error: error.message || 'Failed to update profile' },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
} 