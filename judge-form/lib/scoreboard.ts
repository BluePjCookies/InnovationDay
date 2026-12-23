import { supabase } from '@/lib/supabase'

const PREFIX = 'ID1526v2'

// Penalty size shared by all penalised bytes; admin-editable, 5 if never set (or settings table missing)
export async function getPenaltyPoints() {
  const { data } = await supabase.from('settings').select('value').eq('key', 'penalty_points').maybeSingle()
  const n = Number(data?.value)
  return Number.isFinite(n) && data ? n : 5
}

export async function getScoreboard() {
  const [entries, subs, raw, points] = await Promise.all([
    supabase.from('entries').select('id, name, time_penalty'),
    supabase.from('submission_totals').select('entry_id, weighted_total'),
    supabase.from('submissions').select('*').order('judge_number'),
    getPenaltyPoints(),
  ])
  const err = entries.error ?? subs.error ?? raw.error
  if (err) throw new Error(err.message)

  const rows = (entries.data ?? [])
    .map(e => ({ id: e.id, name: e.name.trim(), penalty: e.time_penalty ? points : 0 }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((e, i) => {
      const totals = (subs.data ?? []).filter(s => s.entry_id === e.id).map(s => Number(s.weighted_total))
      const judges = totals.length
      const mean = judges ? totals.reduce((a, b) => a + b, 0) / judges : 0
      const avg = judges ? Math.max(0, Math.round(mean * 10) / 10 - e.penalty) : 0 // shown with 1 decimal place
      const whole = judges ? Math.max(0, Math.round(mean) - e.penalty) : 0 // the result code keeps whole numbers
      return { id: e.id, byte: `B${e.name.match(/\d+/)?.[0] ?? i + 1}`, name: e.name, judges, avg, whole, penalty: e.penalty }
    })

  const code_string = `${PREFIX};${rows.map(r => `${r.byte}=${r.whole}/${r.judges}`).join(';')}`
  return { rows, code: code_string, submissions: raw.data ?? [] }
}
