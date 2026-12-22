import { supabase } from '@/lib/supabase'
import { JUDGE_NAMES } from '@/lib/criteria'

const CRITERIA = [
  'implemented_features', 'ease_of_use', 'innovation',
  'relevance', 'feasibility',
  'slides', 'poster', 'presentation', 'demonstration', 'qna',
  'technical_merit',
]

export async function POST(req: Request) {
  const body = await req.json()
  const { code, judge_number, entry_id, comments, overwrite } = body

  if (code !== process.env.JUDGE_CODE) {
    return Response.json({ error: 'Wrong access code' }, { status: 401 })
  }
  const isScore = (n: unknown, max: number) => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= max
  if (!entry_id || !isScore(judge_number, JUDGE_NAMES.length) || !CRITERIA.every(c => isScore(body[c], 4))) {
    return Response.json({ error: 'Missing or invalid fields' }, { status: 400 })
  }

  if (!overwrite) {
    const { data } = await supabase.from('submissions').select('entry_id')
      .eq('judge_number', judge_number).eq('entry_id', entry_id).maybeSingle()
    if (data) return Response.json({ error: 'Already submitted', exists: true }, { status: 409 })
  }

  const scores = Object.fromEntries(CRITERIA.map(c => [c, body[c]]))
  const { error } = await supabase.from('submissions').upsert(
    { judge_number, entry_id, comments, ...scores },
    { onConflict: 'judge_number,entry_id' }
  )

  if (error) return Response.json({ error: error.message }, { status: 500 })
  return Response.json({ ok: true })
}
