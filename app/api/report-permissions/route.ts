import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

// POST /api/report-permissions
// Body: { report_id: string, grantee_email?: string, grantee_user_id?: string, role: 'viewer'|'editor'|'owner', can_share?: boolean, can_download?: boolean, can_manage_settings?: boolean }
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    let { report_id, grantee_email, grantee_user_id, role = 'viewer', can_share, can_download, can_manage_settings } = body

    console.log('[API /api/report-permissions][POST] incoming', { report_id, grantee_email, grantee_user_id, role, can_share, can_manage_settings })

    if (!report_id || (!grantee_email && !grantee_user_id)) {
      return NextResponse.json({ error: 'report_id and grantee_email or grantee_user_id are required' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

    // Ensure current user is owner of the report
    const { data: report, error: reportErr } = await supabase
      .from('saved_reports')
      .select('id,user_id')
      .eq('id', report_id)
      .single()

    if (reportErr || !report) return NextResponse.json({ error: 'Report not found' }, { status: 404 })
    if (report.user_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    // Normalize role
    const rawRole = String(role ?? 'viewer').trim().toLowerCase()
    const normalizedRole: 'owner' | 'editor' | 'viewer' = rawRole === 'owner' ? 'owner' : rawRole === 'editor' ? 'editor' : 'viewer'

    // Derive capability flags from role if not provided
    if (can_share === undefined) can_share = normalizedRole === 'owner' || normalizedRole === 'editor'
    if (can_manage_settings === undefined) can_manage_settings = normalizedRole === 'owner'
    if (can_download === undefined) can_download = true

    // Build values
    const values: any = {
      report_id,
      role: normalizedRole,
      can_share,
      can_download,
      can_manage_settings,
    }
    if (grantee_user_id) values.grantee_user_id = grantee_user_id
    if (grantee_email) values.grantee_email = grantee_email

    // Manual upsert to avoid ON CONFLICT on partial unique indexes
    let existingId: string | null = null

    if (grantee_user_id) {
      const { data: existing, error: selErr } = await supabase
        .from('report_permissions')
        .select('id')
        .eq('report_id', report_id)
        .eq('grantee_user_id', grantee_user_id)
        .maybeSingle()
      if (selErr) console.warn('[API /report-permissions][POST] select by user err:', selErr.message)
      existingId = existing?.id ?? null
    } else if (grantee_email) {
      const { data: existing, error: selErr } = await supabase
        .from('report_permissions')
        .select('id')
        .eq('report_id', report_id)
        .eq('grantee_email', grantee_email)
        .maybeSingle()
      if (selErr) console.warn('[API /report-permissions][POST] select by email err:', selErr.message)
      existingId = existing?.id ?? null
    }

    if (existingId) {
      const { data: updated, error: updErr } = await supabase
        .from('report_permissions')
        .update(values)
        .eq('id', existingId)
        .select('*')
        .single()
      if (updErr) {
        console.error('[API /report-permissions][POST] update error:', updErr.message)
        return NextResponse.json({ success: false, error: updErr.message }, { status: 500 })
      }
      console.log('[API /api/report-permissions][POST] updated id =', updated?.id, 'role =', updated?.role)
      return NextResponse.json({ success: true, data: updated })
    } else {
      const { data: inserted, error: insErr } = await supabase
        .from('report_permissions')
        .insert(values)
        .select('*')
        .single()
      if (insErr) {
        console.error('[API /report-permissions][POST] insert error:', insErr.message)
        return NextResponse.json({ success: false, error: insErr.message }, { status: 500 })
      }
      console.log('[API /api/report-permissions][POST] inserted id =', inserted?.id, 'role =', inserted?.role)
      return NextResponse.json({ success: true, data: inserted })
    }
  } catch (e: any) {
    console.error('[API /api/report-permissions][POST] fatal error:', e)
    return NextResponse.json({ success: false, error: e.message || 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/report-permissions?report_id=...&grantee_email=...&grantee_user_id=...
export async function DELETE(req: NextRequest) {
  try {
    const search = req.nextUrl.searchParams
    const report_id = search.get('report_id')
    const grantee_email = search.get('grantee_email')
    const grantee_user_id = search.get('grantee_user_id')

    console.log('[API /api/report-permissions][DELETE] revoke', { report_id, grantee_email, grantee_user_id })

    if (!report_id || (!grantee_email && !grantee_user_id)) {
      return NextResponse.json({ error: 'report_id and one of grantee_email or grantee_user_id required' }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) return NextResponse.json({ error: 'Authentication required' }, { status: 401 })

    // Ensure current user is owner
    const { data: report, error: reportErr } = await supabase
      .from('saved_reports')
      .select('id,user_id')
      .eq('id', report_id)
      .single()

    if (reportErr || !report) return NextResponse.json({ error: 'Report not found' }, { status: 404 })
    if (report.user_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    // Build delete filter
    let query = supabase.from('report_permissions').delete().eq('report_id', report_id)
    if (grantee_user_id) query = query.eq('grantee_user_id', grantee_user_id)
    if (grantee_email) query = query.eq('grantee_email', grantee_email)

    const { error: delErr } = await query
    if (delErr) {
      console.error('[API /api/report-permissions][DELETE] error:', delErr.message)
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 })
    }

    console.log('[API /api/report-permissions][DELETE] revoked')
    return NextResponse.json({ success: true })
  } catch (e: any) {
    console.error('[API /api/report-permissions][DELETE] fatal error:', e)
    return NextResponse.json({ success: false, error: e.message || 'Internal server error' }, { status: 500 })
  }
} 
