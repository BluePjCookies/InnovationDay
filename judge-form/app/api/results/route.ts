import { getScoreboard } from '@/lib/scoreboard'

export async function GET() {
  try {
    const { rows, submissions } = await getScoreboard() // the result code is admin-only
    return Response.json({ rows, submissions })
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 })
  }
}
