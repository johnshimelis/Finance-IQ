import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reportId: string }> }
) {
  try {
    const { reportId } = await params
    console.log('API: Fetching report with ID:', reportId)
    
    if (!reportId) {
      return NextResponse.json(
        { error: 'Report ID is required' },
        { status: 400 }
      )
    }

    const supabase = await createClient()
    
    // Get the current authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      console.log('API: Authentication failed:', authError?.message)
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }
    
    console.log('API: User authenticated:', user.email)

    // Fetch the specific report by ID
    const { data: report, error: fetchError } = await supabase
      .from('saved_reports')
      .select('*')
      .eq('id', reportId)
      .single()

    if (fetchError) {
      console.log('API: Report fetch error:', fetchError.message, fetchError.code)
      if (fetchError.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'Report not found' },
          { status: 404 }
        )
      }
      throw fetchError
    }

    if (!report) {
      console.log('API: Report not found')
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }
    
    console.log('API: Report found:', report.report_name, 'Owner:', report.user_id)

    // Check if user has access to this report
    // Users can access reports they own, public reports, or have explicit permissions
    let hasAccess = report.user_id === user.id || report.is_public
    console.log('API: Initial access check - isOwner:', report.user_id === user.id, 'isPublic:', report.is_public)
    
    if (!hasAccess) {
      // Check if user has explicit permissions through report_permissions table
      console.log('API: Checking explicit permissions for user:', user.email)
      const { data: permissions, error: permissionsError } = await supabase
        .from('report_permissions')
        .select('*')
        .eq('report_id', reportId)
        .eq('grantee_email', user.email)
        .single()
      
      if (!permissionsError && permissions) {
        hasAccess = true
        console.log('API: User has explicit permissions:', permissions.role)
      } else {
        console.log('API: No explicit permissions found:', permissionsError?.message)
      }
    }

    if (!hasAccess) {
      console.log('API: Access denied for user:', user.email)
      return NextResponse.json(
        { error: 'Access denied to this report' },
        { status: 403 }
      )
    }
    
    console.log('API: Access granted, returning report')
    return NextResponse.json({
      success: true,
      data: report
    })

  } catch (error: any) {
    console.error('API: Error fetching report:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch report' },
      { status: 500 }
    )
  }
} 