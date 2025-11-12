import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { NextRequest, NextResponse } from 'next/server'

// POST: Add user to waitlist
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const body = await request.json()
    
    const {
      email,
      first_name,
      last_name,
      company_name,
      phone,
      notes,
    } = body

    // Validate required fields
    if (!email) {
      return NextResponse.json(
        { success: false, error: 'Email is required' },
        { status: 400 }
      )
    }

    if (!first_name || !first_name.trim()) {
      return NextResponse.json(
        { success: false, error: 'First name is required' },
        { status: 400 }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { success: false, error: 'Invalid email format' },
        { status: 400 }
      )
    }

    const normalizedEmail = email.toLowerCase().trim()

    // Check if email is already on the waitlist
    const { data: existingWaitlistEntry, error: waitlistCheckError } = await supabase
      .from('waitlist')
      .select('email')
      .eq('email', normalizedEmail)
      .maybeSingle()

    if (existingWaitlistEntry) {
      return NextResponse.json(
        { success: false, error: 'This email is already on the waitlist' },
        { status: 409 }
      )
    }

    // Check if user already has an account on the platform
    // Only check if service role key is available
    if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
      try {
        const adminClient = createAdminClient()
        const { data: { users }, error: adminError } = await adminClient.auth.admin.listUsers()
        
        if (!adminError && users) {
          const userExists = users.some(user => user.email?.toLowerCase() === normalizedEmail)
          if (userExists) {
            return NextResponse.json(
              { success: false, error: 'This email already has an account. Please log in instead.' },
              { status: 409 }
            )
          }
        }
      } catch (adminCheckError) {
        // If admin check fails, log but don't block - allow the waitlist entry
        // This is a safety check, not a hard requirement
        console.warn('[API /api/waitlist][POST] Admin check failed:', adminCheckError)
      }
    } else {
      console.warn('[API /api/waitlist][POST] SUPABASE_SERVICE_ROLE_KEY not set - skipping account check')
    }

    // Insert into waitlist table
    const { data, error } = await supabase
      .from('waitlist')
      .insert({
        email: normalizedEmail,
        first_name: first_name?.trim() || null,
        last_name: last_name?.trim() || null,
        company_name: company_name?.trim() || null,
        phone: phone?.trim() || null,
        notes: notes?.trim() || null,
      })
      .select()
      .single()

    if (error) {
      // Check if it's a duplicate email error (fallback check)
      if (error.code === '23505') {
        return NextResponse.json(
          { success: false, error: 'This email is already on the waitlist' },
          { status: 409 }
        )
      }

      console.error('[API /api/waitlist][POST] error:', error)
      return NextResponse.json(
        {
          success: false,
          error: error.message || 'Failed to join waitlist',
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data,
      message: 'Successfully joined the waitlist!',
    })
  } catch (error: any) {
    console.error('[API /api/waitlist][POST] fatal error:', error)
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Internal server error',
      },
      { status: 500 }
    )
  }
}

