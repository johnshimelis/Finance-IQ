import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the current authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required', authenticated: false },
        { status: 401 }
      )
    }
    
    try {
      // Check if userData table exists and if the user has a record
      const { data: userData, error: fetchError } = await supabase
        .from('userdata')
        .select('first_name, last_name, company_name')
        .eq('id', user.id)
        .single()
      
      // Handle specific case of table not existing
      if (fetchError && fetchError.code === '42P01') {
        return NextResponse.json({
          profileCompleted: false,
          authenticated: true,
          setupRequired: true,
          error: "The userData table doesn't exist. Please run the SQL setup script first.",
          email: user.email
        })
      }
      
      // For any other error (except not found), throw it
      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError
      }
      
      // Check if profile is complete
      const profileCompleted = !!(
        userData && 
        userData.first_name && 
        userData.last_name && 
        userData.company_name
      )
      
      return NextResponse.json({
        profileCompleted,
        authenticated: true,
        setupRequired: false,
        email: user.email
      })
      
    } catch (error: any) {
      console.error('Error checking user profile:', error)
      return NextResponse.json(
        { 
          error: error.message || 'Failed to check profile', 
          authenticated: true,
          profileCompleted: false,
          email: user.email
        },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error', authenticated: false },
      { status: 500 }
    )
  }
} 