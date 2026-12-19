import { supabase } from '@/lib/supabase'
import { getScoreboard } from '@/lib/scoreboard'

// One endpoint: { code, action: 'list' }, { code, action: 'penalty', entry_id, value } or { code, action: 'delete', judge_number, entry_id? }
export async function POST(req: Request) {
  const { code, action, judge_number, entry_id, value } = await req.json()
  if (!process.env.JUDGE_CODE || code !== process.env.JUDGE_CODE) {
    return Response.json({ error: 'Wrong access code' }, { status: 401 })
  }

  if (action === 'penalty') {
    if (!entry_id || typeof value !== 'boolean') return Response.json({ error: 'Invalid request' }, { status: 400 })
    const { error } = await supabase.from('entries').update({ time_penalty: value }).eq('id', entry_id)
    if (error) return Response.json({ error: error.message }, { status: 500 })
    return Response.json({ ok: true })
  }

  if (action === 'delete') {
    if (!Number.isInteger(judge_number)) return Response.json({ error: 'Invalid judge' }, { status: 400 })
    let q = supabase.from('submissions').delete().eq('judge_number', judge_number)
    if (entry_id) q = q.eq('entry_id', entry_id) // omit entry_id = wipe all of this judge's submissions
    const { error } = await q
    if (error) return Response.json({ error: error.message }, { status: 500 })
    return Response.json({ ok: true })
  }

  const [entries, subs, board] = await Promise.all([
    supabase.from('entries').select('id, name, time_penalty').order('name'),
    supabase.from('submissions').select('judge_number, entry_id').order('judge_number'),
    getScoreboard().catch(e => ({ error: e as Error, code: '' })),
  ])
  const err = entries.error ?? subs.error ?? ('error' in board ? board.error : null)
  if (err) return Response.json({ error: err.message }, { status: 500 })
  return Response.json({ entries: entries.data, submissions: subs.data, code: board.code })
}
