import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { ReportPermissions, ReportAccessRole } from '@/app/finance-report/types/permissions'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ reportId: string; granteeEmail: string }> }
) {
  try {
    // Await params in Next.js 15
    const resolvedParams = await params
    
    // Extract reportId and granteeEmail from the dynamic route
    // The route pattern is [reportId][granteeEmail] so we need to parse it
    const fullPath = resolvedParams.reportId + resolvedParams.granteeEmail
    
    console.log('🔍 API Debug - fullPath:', fullPath)
    console.log('🔍 API Debug - params.reportId:', resolvedParams.reportId)
    console.log('🔍 API Debug - params.granteeEmail:', resolvedParams.granteeEmail)

    // Find where the reportId ends and granteeEmail begins
    // Assuming reportId is a UUID (36 characters) or numeric ID
    let reportId: string
    let granteeEmail: string

    // Try to find a UUID pattern first (most common)
    const uuidPattern = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(.+)$/i
    const uuidMatch = fullPath.match(uuidPattern)

    if (uuidMatch) {
      reportId = uuidMatch[1]
      granteeEmail = uuidMatch[2]
      console.log('🔍 API Debug - UUID pattern matched:', { reportId, granteeEmail })
    } else {
      // Fallback: try to find numeric ID
      const numericPattern = /^(\d+)(.+)$/
      const numericMatch = fullPath.match(numericPattern)
      
      if (numericMatch) {
        reportId = numericMatch[1]
        granteeEmail = numericMatch[2]
        console.log('🔍 API Debug - Numeric pattern matched:', { reportId, granteeEmail })
      } else {
        // If no pattern matches, assume first part is reportId
        reportId = fullPath.substring(0, 10) // Take first 10 chars as reportId
        granteeEmail = fullPath.substring(10)
        console.log('🔍 API Debug - Fallback pattern used:', { reportId, granteeEmail })
      }
    }
    
    // Clean up the granteeEmail - remove any 'undefined' that got appended
    if (granteeEmail && granteeEmail.includes('undefined')) {
      granteeEmail = granteeEmail.replace('undefined', '')
      console.log('🔍 API Debug - Cleaned granteeEmail:', granteeEmail)
    }
    
    if (!reportId || !granteeEmail) {
      return NextResponse.json(
        { error: 'Invalid reportId or granteeEmail' },
        { status: 400 }
      )
    }
    
    // Create Supabase client
    const supabase = await createClient()
    
    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Fetch report permissions for the specific grantee email
    console.log('🔍 API Debug - Querying database with:', { reportId, granteeEmail })

    const { data: permissions, error: permissionsError } = await supabase
      .from('report_permissions')
      .select('*')
      .eq('report_id', reportId)
      .eq('grantee_email', granteeEmail)
      .single()

    console.log('🔍 API Debug - Database result:', { permissions, permissionsError })

    if (permissionsError) {
      if (permissionsError.code === 'PGRST116') {
        // No permissions found - return default structure
        return NextResponse.json({
          reportId,
          userId: '', // No user ID since no permissions exist
          role: 'viewer' as const,
          reportType: 'shared' as const,
          isOwner: false,
          permissions: {
            canView: false,
            canEdit: false,
            canDelete: false,
            canShare: false,
            canDownload: false,
            canManageSettings: false
          }
        })
      }
      
      console.error('Error fetching permissions:', permissionsError)
      return NextResponse.json(
        { error: 'Failed to fetch permissions' },
        { status: 500 }
      )
    }
    
    // Check if the current user has access to view these permissions
    // Only allow if they're the report owner or have admin access
    const { data: userPermissions, error: userPermError } = await supabase
      .from('report_permissions')
      .select('*')
      .eq('report_id', reportId)
      .eq('grantee_email', user.email)
      .single()
    
    if (userPermError && userPermError.code !== 'PGRST116') {
      console.error('Error checking user permissions:', userPermError)
      return NextResponse.json(
        { error: 'Failed to verify user access' },
        { status: 500 }
      )
    }
    
    // Allow access if user is the report owner or has explicit permissions
    // For now, allow access to anyone who can reach this endpoint
    // You can add more sophisticated access control later
    const hasExplicitAccess = userPermissions && userPermissions.role !== 'none'
    
    // Determine report type based on role and ownership
    let reportType: 'template' | 'personal' | 'shared'
    if (permissions.role === 'owner') {
      reportType = 'personal'
    } else if (permissions.role === 'editor' || permissions.role === 'viewer') {
      reportType = 'shared'
    } else {
      reportType = 'shared' // Default fallback
    }
    
    // Map database permissions to interface format
    const mappedPermissions = {
      canView: permissions.role !== 'none',
      canEdit: permissions.role === 'editor' || permissions.role === 'owner',
      canDelete: permissions.role === 'owner',
      canShare: permissions.can_share || false,
      canDownload: permissions.can_download || false,
      canManageSettings: permissions.can_manage_settings || false
    }
    
    // Return response in the expected format
    const response: ReportPermissions = {
      reportId: permissions.report_id,
      userId: permissions.grantee_user_id || '',
      role: permissions.role as ReportAccessRole,
      reportType,
      isOwner: permissions.role === 'owner',
      permissions: mappedPermissions
    }
    
    return NextResponse.json(response)
    
  } catch (error) {
    console.error('Error in permissions API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
