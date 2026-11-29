import { supabase } from '@/lib/supabase'

const PREFIX = 'ID1526v2'

export async function GET() {
  const [entries, subs, raw] = await Promise.all([
    supabase.from('entries').select('id, name'),
    supabase.from('submission_totals').select('entry_id, weighted_total'),
    supabase.from('submissions').select('*').order('judge_number'),
  ])
  const err = entries.error ?? subs.error ?? raw.error
  if (err) return Response.json({ error: err.message }, { status: 500 })

  const rows = (entries.data ?? [])
    .map(e => ({ id: e.id, name: e.name.trim() }))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
    .map((e, i) => {
      const totals = (subs.data ?? []).filter(s => s.entry_id === e.id).map(s => Number(s.weighted_total))
      const judges = totals.length
      const avg = judges ? Math.round(totals.reduce((a, b) => a + b, 0) / judges) : 0 // ponytail: whole numbers to match the code format; drop Math.round for decimals
      return { id: e.id, byte: `B${e.name.match(/\d+/)?.[0] ?? i + 1}`, name: e.name, judges, avg }
    })

  const code_string = `${PREFIX};${rows.map(r => `${r.byte}=${r.avg}/${r.judges}`).join(';')}`
  return Response.json({ rows, code: code_string, submissions: raw.data ?? [] })
}
