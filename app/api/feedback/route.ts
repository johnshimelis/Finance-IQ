import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { NextRequest, NextResponse } from 'next/server'
import { createUserFeedback, getUserFeedback, getAllFeedback, createClickUpTask } from '@/app/lib/feedback'
import { FeedbackFormData } from '@/types/feedback'

// POST: Create new feedback
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the user from the session without accessing the users table
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    

    // const user = session.user
    const body = await request.json()
    
    // Validate required fields
    if (!body.description) {
      return NextResponse.json(
        { error: 'Description is required' },
        { status: 400 }
      )
    }

    // Add default feedback_type if not provided
    const feedbackData = {
      ...body,
      feedback_type: body.feedback_type || 'page'
    }
    let result : any =null
    // Create feedback in database
    if (!sessionError &&  session?.user){
       result = await createUserFeedback(session?.user.id,feedbackData)
    }
    else{
      result = await createUserFeedback("anonymous",feedbackData)
    }
    
    // Attempt to create ClickUp task (non-blocking)
    let clickupResult = null
    try {
      const clickupData: FeedbackFormData = {
        description: feedbackData.description,
        feedback_type: feedbackData.feedback_type,
        target_id: feedbackData.target_id,
        target_name: feedbackData.target_name
      }
      
      clickupResult = await createClickUpTask(clickupData)
      
      if (clickupResult?.success) {
        console.log('✅ Feedback created with ClickUp integration')
      } else if (clickupResult?.error) {
        console.warn('⚠️ Feedback created but ClickUp integration failed:', clickupResult.error)
      }
    } catch (clickupError) {
      console.warn('⚠️ Feedback created but ClickUp integration encountered an error:', clickupError)
    }
    
    return NextResponse.json({
      success: true,
      data: result.data,
      clickup: clickupResult || { success: false, message: 'ClickUp integration not configured or failed' }
    })
  } catch (error: any) {
    console.error('Error creating feedback:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Internal server error'
      },
      { status: 500 }
    )
  }
}

// GET: Fetch feedback (user's own or all for admins)
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    
    // Get the user from the session without accessing the users table
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    if (sessionError || !session?.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const user = session.user
    
    // Check if user is admin
    const isAdmin = session.user.user_metadata?.role === 'admin'
    const feedback = isAdmin ? await getAllFeedback() : await getUserFeedback(session.user.id)
    
    return NextResponse.json({
      success: true,
      data: feedback
    })
  } catch (error: any) {
    console.error('Error fetching feedback:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Internal server error'
      },
      { status: 500 }
    )
  }
} 