import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: '' }, { status: 401 })
    }

    // Get instance_id from query parameters
    const { searchParams } = new URL(request.url)
    const instance_id = searchParams.get('instance_id')

    if (!instance_id) {
      return NextResponse.json({ error: 'Instance ID is required' }, { status: 400 })
    }

    console.log("📝 [GET] instance_id received:", instance_id, "user_id:", user.id)

    // Get chat sessions for the user filtered by instance_id, ordered by last message
    const { data: sessions, error } = await supabase
      .from('chat_sessions')
      .select('*')
      .eq('user_id', user.id)
      .eq('instance_id', instance_id)
      .order('last_message_at', { ascending: false })

    console.log("📦 [GET] sessions fetched:", { count: sessions?.length || 0, instance_id })

    if (error) {
      console.error('Error fetching chat sessions:', error)
      return NextResponse.json({ error: 'Failed to fetch sessions' }, { status: 500 })
    }

    return NextResponse.json({ sessions })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}


export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }


    const body = await request.json()
    const { session_name, messages, instance_id } = body

    if (!session_name || !messages) {
      return NextResponse.json({ error: 'Session name and messages are required' }, { status: 400 })
    }

    if (!instance_id) {
      return NextResponse.json({ error: 'Instance ID is required' }, { status: 400 })
    }

    // Create new chat session
    const { data: session, error } = await supabase
      .from('chat_sessions')
      .insert({
        user_id: user.id,
        session_name,
        messages,
        instance_id
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating chat session:', error)
      return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })
    }

    return NextResponse.json({ session })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { session_id, session_name, messages } = body

    if (!session_id) {
      return NextResponse.json({ error: 'Session ID is required' }, { status: 400 })
    }






    
    // Update existing chat session
    const updateData: any = {}
    if (session_name !== undefined) updateData.session_name = session_name
    if (messages !== undefined) updateData.messages = messages

    const { data: session, error } = await supabase
      .from('chat_sessions')
      .update(updateData)
      .eq('id', session_id)
      .eq('user_id', user.id) // Ensure user owns the session
      .select()
      .single()

    if (error) {
      console.error('Error updating chat session:', error)
      return NextResponse.json({ error: 'Failed to update session' }, { status: 500 })
    }

    if (!session) {
      return NextResponse.json({ error: 'Session not found' }, { status: 404 })
    }

    return NextResponse.json({ session })
    } catch (error) {
      console.error('Unexpected error:', error)
      return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
  }

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const session_id = searchParams.get('session_id')

    if (!session_id) {
      return NextResponse.json({ error: 'Session ID is required' }, { status: 400 })
    }

    // Delete chat session
    const { error } = await supabase
      .from('chat_sessions')
      .delete()
      .eq('id', session_id)
      .eq('user_id', user.id) // Ensure user owns the session

    if (error) {
      console.error('Error deleting chat session:', error)
      return NextResponse.json({ error: 'Failed to delete session' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}