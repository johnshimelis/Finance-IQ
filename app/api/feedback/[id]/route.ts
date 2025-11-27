import { createClient } from '@/utils/supabase/server'
import { NextRequest, NextResponse } from 'next/server'
import { updateFeedback, deleteUserFeedback, updateClickUpTaskStatus } from '@/app/lib/feedback'
// PATCH: Update feedback (admin only)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    const { data: { session }, error: authError } = await supabase.auth.getSession()
    
    if (authError || !session?.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check if user is admin
    if (session.user.user_metadata?.role !== 'admin') {
      return NextResponse.json(
        { error: 'Admin access required' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const result = await updateFeedback(params.id, body)
    
    // Attempt to update ClickUp task status if status was changed (non-blocking)
    let clickupResult = null
    if (body.status) {
      try {
        // Note: This assumes you have a way to track ClickUp task IDs
        // You might want to add a clickup_task_id field to your feedback table
        console.log(`Attempting to update ClickUp task status for feedback ${params.id} to ${body.status}`)
        
        // For now, we'll log this but not actually update since we don't have the task ID stored
        // In a future update, you should store the ClickUp task ID when creating feedback
        console.warn('⚠️ ClickUp task status update skipped: Task ID not stored in database')
        
        clickupResult = { 
          success: false, 
          message: 'ClickUp task ID not available. Consider adding clickup_task_id field to feedback table.' 
        }
      } catch (clickupError) {
        console.warn('⚠️ ClickUp status update encountered an error:', clickupError)
        clickupResult = { success: false, error: 'ClickUp update failed' }
      }
    }
    
    return NextResponse.json({
      success: true,
      data: result.data,
      clickup: clickupResult
    })
  } catch (error: any) {
    console.error('Error updating feedback:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Internal server error'
      },
      { status: 500 }
    )
  }
}

// DELETE: Delete feedback (user can delete their own, admin can delete any)
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    const { data: { session }, error: authError } = await supabase.auth.getSession()
    
    if (authError || !session?.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Check if user is admin
    const isAdmin = session.user.user_metadata?.role === 'admin'
    
    if (isAdmin) {
      // Admin can delete any feedback by marking as completed
      const result = await updateFeedback(params.id, { status: 'completed' })
      return NextResponse.json({
        success: true,
        message: 'Feedback deleted successfully'
      })
    } else {
      // Regular user can only delete their own feedback
      const result = await deleteUserFeedback(params.id, session.user.id)
      return NextResponse.json({
        success: true,
        message: 'Feedback deleted successfully'
      })
    }
  } catch (error: any) {
    console.error('Error deleting feedback:', error)
    
    // Handle case where feedback doesn't exist
    if (error.code === 'PGRST116') {
      return NextResponse.json({
        success: false,
        message: 'No feedback found'
      }, { status: 404 })
    }
    
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Internal server error'
      },
      { status: 500 }
    )
  }
} 