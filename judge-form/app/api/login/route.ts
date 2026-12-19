export async function POST(req: Request) {
  const { code } = await req.json()
  if (code !== process.env.JUDGE_CODE) return Response.json({ error: 'Wrong access code' }, { status: 401 })
  return Response.json({ ok: true })
}
