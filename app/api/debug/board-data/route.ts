import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

// GET /api/debug/board-data
// This endpoint shows all board and sharing data for debugging
export async function GET(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
    }

    // Get all saved_boards
    const { data: boards, error: boardsError } = await supabase
      .from('saved_boards')
      .select('*')
      .order('created_at', { ascending: false })

    // Get all board_shares
    const { data: shares, error: sharesError } = await supabase
      .from('board_shares')
      .select('*')
      .order('created_at', { ascending: false })

    // Get board_shares with board details
    const { data: sharesWithBoards, error: sharesWithBoardsError } = await supabase
      .from('board_shares')
      .select(`
        *,
        saved_boards!inner(
          id,
          board_name,
          user_id,
          is_public,
          public_key
        )
      `)
      .order('created_at', { ascending: false })

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email
        },
        boards: {
          data: boards,
          error: boardsError,
          count: boards?.length || 0
        },
        shares: {
          data: shares,
          error: sharesError,
          count: shares?.length || 0
        },
        sharesWithBoards: {
          data: sharesWithBoards,
          error: sharesWithBoardsError,
          count: sharesWithBoards?.length || 0
        }
      }
    })

  } catch (error) {
    console.error('[API /debug/board-data] Error:', error)
    return NextResponse.json({ 
      success: false, 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 })
  }
}