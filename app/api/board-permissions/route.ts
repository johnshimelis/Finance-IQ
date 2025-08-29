import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

// POST /api/board-permissions
// Body: { board_id: string, grantee_email?: string, grantee_user_id?: string, role: 'viewer'|'editor'|'owner', can_share?: boolean, can_edit?: boolean, can_duplicate?: boolean }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    let { board_id, grantee_email, grantee_user_id, role = 'viewer', can_share, can_edit, can_duplicate } = body

    console.log('[API /api/board-permissions][POST] incoming', { board_id, grantee_email, grantee_user_id, role, can_share, can_edit, can_duplicate })

    if (!board_id || (!grantee_email && !grantee_user_id)) {
      return NextResponse.json({ error: 'board_id and grantee_email or grantee_user_id are required' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

    // Ensure current user is owner of the board
    const { data: board, error: boardErr } = await supabase
      .from('saved_boards')
      .select('id,user_id')
      .eq('id', board_id)
      .single()

    if (boardErr || !board) return NextResponse.json({ error: 'Board not found' }, { status: 404 })
    if (board.user_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    // Normalize role
    const rawRole = String(role ?? 'viewer').trim().toLowerCase()
    const normalizedRole: 'owner' | 'editor' | 'viewer' = rawRole === 'owner' ? 'owner' : rawRole === 'editor' ? 'editor' : 'viewer'

    // Derive capability flags from role if not provided
    if (can_share === undefined) can_share = normalizedRole === 'owner' || normalizedRole === 'editor'
    if (can_edit === undefined) can_edit = normalizedRole === 'owner' || normalizedRole === 'editor'
    if (can_duplicate === undefined) can_duplicate = normalizedRole === 'owner' || normalizedRole === 'editor'

    // Build values for board_shares table
    const values: any = {
      board_id,
      shared_by_user_id: user.id, // Add the user who is creating the share
      can_view: true, // Always true for any role
      can_edit,
      can_duplicate,
    }
    if (grantee_user_id) values.shared_with_user_id = grantee_user_id
    if (grantee_email) values.shared_with_email = grantee_email

    // Manual upsert to avoid ON CONFLICT on partial unique indexes
    let existingId: string | null = null

    if (grantee_user_id) {
      const { data: existing, error: selErr } = await supabase
        .from('board_shares')
        .select('id')
        .eq('board_id', board_id)
        .eq('shared_with_user_id', grantee_user_id)
        .maybeSingle()
      if (selErr) console.warn('[API /board-permissions][POST] select by user err:', selErr.message)
      existingId = existing?.id ?? null
    } else if (grantee_email) {
      const { data: existing, error: selErr } = await supabase
        .from('board_shares')
        .select('id')
        .eq('board_id', board_id)
        .eq('shared_with_email', grantee_email)
        .maybeSingle()
      if (selErr) console.warn('[API /board-permissions][POST] select by email err:', selErr.message)
      existingId = existing?.id ?? null
    }

    if (existingId) {
      const { data: updated, error: updErr } = await supabase
        .from('board_shares')
        .update(values)
        .eq('id', existingId)
        .select('*')
        .single()
      if (updErr) {
        console.error('[API /board-permissions][POST] update error:', updErr.message)
        return NextResponse.json({ success: false, error: updErr.message }, { status: 500 })
      }
      console.log('[API /api/board-permissions][POST] updated id =', updated?.id, 'role =', normalizedRole)
      return NextResponse.json({ success: true, data: updated })
    } else {
      console.log('[API /board-permissions][POST] inserting values:', values)
      const { data: inserted, error: insErr } = await supabase
        .from('board_shares')
        .insert(values)
        .select('*')
        .single()
      if (insErr) {
        console.error('[API /board-permissions][POST] insert error:', insErr.message)
        return NextResponse.json({ success: false, error: insErr.message }, { status: 500 })
      }
      console.log('[API /api/board-permissions][POST] inserted id =', inserted?.id, 'role =', normalizedRole)
      return NextResponse.json({ success: true, data: inserted })
    }
  } catch (e: any) {
    console.error('[API /api/board-permissions][POST] fatal error:', e)
    return NextResponse.json({ success: false, error: e.message || 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/board-permissions?board_id=...&grantee_email=...&grantee_user_id=...
export async function DELETE(req: NextRequest) {
  try {
    const search = req.nextUrl.searchParams
    const board_id = search.get('board_id')
    const grantee_email = search.get('grantee_email')
    const grantee_user_id = search.get('grantee_user_id')

    console.log('[API /api/board-permissions][DELETE] revoke', { board_id, grantee_email, grantee_user_id })

    if (!board_id || (!grantee_email && !grantee_user_id)) {
      return NextResponse.json({ error: 'board_id and one of grantee_email or grantee_user_id required' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

    // Ensure current user is owner
    const { data: board, error: boardErr } = await supabase
      .from('saved_boards')
      .select('id,user_id')
      .eq('id', board_id)
      .single()

    if (boardErr || !board) return NextResponse.json({ error: 'Board not found' }, { status: 404 })
    if (board.user_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    // Build delete filter
    let query = supabase.from('board_shares').delete().eq('board_id', board_id)
    if (grantee_user_id) query = query.eq('shared_with_user_id', grantee_user_id)
    if (grantee_email) query = query.eq('shared_with_email', grantee_email)

    const { error: delErr } = await query
    if (delErr) {
      console.error('[API /api/board-permissions][DELETE] error:', delErr.message)
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 })
    }

    console.log('[API /api/board-permissions][DELETE] revoked')
    return NextResponse.json({ success: true })
  } catch (e: any) {
    console.error('[API /api/board-permissions][DELETE] fatal error:', e)
    return NextResponse.json({ success: false, error: e.message || 'Internal server error' }, { status: 500 })
  }
}