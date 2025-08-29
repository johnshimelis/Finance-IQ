import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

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
    
    // Get the form data from the request
    const formData = await request.json()
    const { firstName, lastName, companyName, phone, referralCode, termsAccepted } = formData
    
    // Validate required fields
    if (!firstName || !lastName || !companyName) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }
    
    try {
      // First check if userData table exists and if the user has a record
      const { data: existingData, error: fetchError } = await supabase
        .from('userdata')
        .select('id')
        .eq('id', user.id)
        .single()
      
      // Handle specific case of table not existing
      if (fetchError && fetchError.code === '42P01') {
        return NextResponse.json(
          { error: 'The userData table doesn\'t exist. Please run the SQL setup script first.' },
          { status: 500 }
        )
      }
      
      // For any other error (except not found), return it
      if (fetchError && fetchError.code !== 'PGRST116') {
        throw fetchError
      }
      
      let result
      
      // If no record exists, we need to create it
      if (!existingData) {
        result = await supabase
          .from('userdata')
          .insert({
            id: user.id,
            email: user.email,
            first_name: firstName,
            last_name: lastName,
            company_name: companyName,
            phone: phone,
            referral_code: referralCode,
            terms_accepted: termsAccepted,
            updated_at: new Date().toISOString()
          })
      } else {
        // If record exists, try to use the RPC function to update it
        result = await supabase.rpc('update_user_data', {
          _user_id: user.id,
          _first_name: firstName,
          _last_name: lastName,
          _company_name: companyName,
          _phone: phone,
          _referral_code: referralCode,
          _terms_accepted: termsAccepted
        })
        
        // If RPC fails, fallback to direct update
        if (result.error && result.error.code === '42883') { // Function doesn't exist
          result = await supabase
            .from('userdata')
            .update({
              first_name: firstName,
              last_name: lastName,
              company_name: companyName,
              phone: phone,
              referral_code: referralCode,
              terms_accepted: termsAccepted,
              updated_at: new Date().toISOString()
            })
            .eq('id', user.id)
        }
      }
      
      if (result.error) {
        throw result.error
      }
      
      return NextResponse.json({ success: true })
    } catch (error: any) {
      console.error('Error updating user data:', error)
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