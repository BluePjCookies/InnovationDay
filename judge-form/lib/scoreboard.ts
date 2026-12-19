import { supabase } from '@/lib/supabase'

const PREFIX = 'ID1526v2'
const PENALTY = 5

export async function getScoreboard() {
  const [entries, subs, raw] = await Promise.all([
    supabase.from('entries').select('id, name, time_penalty'),
    supabase.from('submission_totals').select('entry_id, weighted_total'),
    supabase.from('submissions').select('*').order('judge_number'),
  ])
  const err = entries.error ?? subs.error ?? raw.error
  if (err) throw new Error(err.message)

  const rows = (entries.data ?? [])
    .map(e => ({ id: e.id, name: e.name.trim(), penalty: !!e.time_penalty }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((e, i) => {
      const totals = (subs.data ?? []).filter(s => s.entry_id === e.id).map(s => Number(s.weighted_total))
      const judges = totals.length
      const raw = judges ? Math.round(totals.reduce((a, b) => a + b, 0) / judges) : 0
      const avg = e.penalty && judges ? Math.max(0, raw - PENALTY) : raw // ponytail: whole numbers to match the code format; drop Math.round for decimals
      return { id: e.id, byte: `B${e.name.match(/\d+/)?.[0] ?? i + 1}`, name: e.name, judges, avg, penalty: e.penalty }
    })

  const code_string = `${PREFIX};${rows.map(r => `${r.byte}=${r.avg}/${r.judges}`).join(';')}`
  return { rows, code: code_string, submissions: raw.data ?? [] }
}
