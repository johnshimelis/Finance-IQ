import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    const { reportId, makePublic } = await request.json()
    
    if (!reportId || typeof makePublic !== 'boolean') {
      return NextResponse.json(
        { error: 'Report ID and makePublic flag are required' },
        { status: 400 }
      )
    }

    // Create Supabase client
    const supabase = await createClient()
    
    // Authenticate the request
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check if user owns the report
    const { data: report, error: reportError } = await supabase
      .from('saved_reports')
      .select('user_id, is_public')
      .eq('id', reportId)
      .single()

    if (reportError || !report) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    if (report.user_id !== user.id) {
      return NextResponse.json(
        { error: 'Unauthorized to modify this report' },
        { status: 403 }
      )
    }

    // Update the report's public status
    const updateData: any = { is_public: makePublic }
    
    if (makePublic) {
      // Generate a new public key when making public
      updateData.public_key = reportId
    } else {
      // Remove public key when making private
      updateData.public_key = null
    }

    const { data: updatedReport, error: updateError } = await supabase
      .from('saved_reports')
      .update(updateData)
      .eq('id', reportId)
      .select('id, is_public, public_key')
      .single()

    if (updateError) {
      console.error('Error updating report public status:', updateError)
      return NextResponse.json(
        { error: 'Failed to update report status' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        reportId: updatedReport.id,
        isPublic: updatedReport.is_public,
        publicKey: updatedReport.public_key
      }
    })

  } catch (error) {
    console.error('Error in public toggle endpoint:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
