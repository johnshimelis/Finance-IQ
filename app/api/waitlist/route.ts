import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { NextRequest, NextResponse } from 'next/server'
import { createEmailTransporter, sendEmailWithRetry } from '@/lib/email'

export const runtime = 'nodejs' // ensure Node runtime (Nodemailer won't run on edge)

function waitlistConfirmationEmailHtml({
  firstName,
  fullName,
  companyName,
}: {
  firstName?: string
  fullName?: string
  companyName?: string | null
}) {
  const greeting = firstName || fullName || 'there'
  const companyText = companyName ? ` at ${companyName}` : ''

  return `
  <div style="font-family:Arial, sans-serif;max-width:640px;margin:0 auto;padding:24px;border:1px solid #eee;border-radius:12px;background:#fff;">
    <div style="text-align:center;margin-bottom:24px;">
      <h1 style="margin:0;color:#4338ca;font-size:24px;">FinanceIQ</h1>
    </div>
    
    <h2 style="margin:0 0 16px 0;color:#111;font-size:20px;">Welcome to the Waitlist, ${greeting}!</h2>
    
    <div style="background:#f8fafc;padding:16px;border-radius:8px;margin:16px 0;">
      <p style="margin:0;color:#444;font-size:16px;line-height:1.6;">
        Thank you for joining the FinanceIQ waitlist${companyText}! We're excited to have you on board.
      </p>
    </div>
    
    <div style="margin:24px 0;">
      <p style="color:#666;font-size:15px;line-height:1.6;margin:0 0 12px 0;">
        We're working hard to bring you the best financial intelligence platform. You'll be among the first to know when we launch.
      </p>
      <p style="color:#666;font-size:15px;line-height:1.6;margin:0;">
        In the meantime, we'll keep you updated on our progress and any exclusive early access opportunities.
      </p>
    </div>
    
    <div style="border-top:1px solid #eee;padding-top:16px;margin-top:24px;">
      <p style="color:#666;margin:0 0 8px 0;font-size:14px;">If you have any questions, feel free to reach out to us.</p>
    </div>
    
    <div style="text-align:center;margin-top:24px;color:#888;font-size:12px;">
      <p style="margin:0;">This email was sent from FinanceIQ</p>
    </div>
  </div>`
}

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

    // Send confirmation email (don't fail if email fails)
    try {
      const transporter = createEmailTransporter()
      const fromName = process.env.SMTP_FROM_NAME || 'FinanceIQ'
      // Use SMTP_FROM_EMAIL if set, otherwise fall back to SMTP_USER
      const fromEmail = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || 'noreply@example.com'
      const smtpUser = process.env.SMTP_USER

      // Log for debugging - the profile picture comes from SMTP_USER, not fromEmail
      console.log('[API /api/waitlist][POST] Email config:', {
        smtpUser,
        fromEmail,
        fromName,
        note: 'Gmail profile picture will show the account associated with SMTP_USER, not fromEmail'
      })

      const fullName = [first_name, last_name].filter(Boolean).join(' ') || first_name || 'there'

      await sendEmailWithRetry(transporter, {
        from: `"${fromName}" <${fromEmail}>`,
        to: normalizedEmail,
        subject: 'Welcome to the FinanceIQ Waitlist!',
        html: waitlistConfirmationEmailHtml({
          firstName: first_name,
          fullName,
          companyName: company_name,
        }),
      })

      console.log('[API /api/waitlist][POST] Confirmation email sent successfully')
    } catch (emailError: any) {
      // Log but don't fail the waitlist submission if email fails
      console.error('[API /api/waitlist][POST] Failed to send confirmation email:', emailError.message)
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

