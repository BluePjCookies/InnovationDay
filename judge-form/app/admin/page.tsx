'use client'
import { useState, FormEvent } from 'react'
import { JUDGE_NAMES } from '@/lib/criteria'

type Data = { code: string; penalty_points: number; entries: { id: string; name: string; time_penalty: boolean | null }[]; submissions: { judge_number: number; entry_id: string }[] }

// Unlinked admin page. Code is held in memory only: refreshing the page logs out.
export default function Admin() {
  const [code, setCode] = useState('')
  const [data, setData] = useState<Data | null>(null)
  const [err, setErr] = useState('')
  const [copied, setCopied] = useState(false)

  async function call(body: object) {
    setErr('')
    const res = await fetch('/api/admin', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, ...body }),
    })
    const d = await res.json()
    if (!res.ok) { setErr(d.error); return null }
    return d
  }
  const load = async () => { const d = await call({ action: 'list' }); if (d) setData(d); return !!d }

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    await load()
  }
  async function del(judge_number: number, entry_id?: string, label = '') {
    if (!confirm(`Delete ${label}? This cannot be undone.`)) return
    if (await call({ action: 'delete', judge_number, entry_id })) load()
  }

  if (!data) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-4">
        <h1 className="mb-4 text-2xl font-bold">Admin login</h1>
        <form onSubmit={login} className="card grid gap-3">
          <label className="field"><span className="label">Access code</span>
            <input type="password" required value={code} onChange={e => setCode(e.target.value)} />
          </label>
          {err && <p role="alert" className="text-sm font-medium text-red-400">{err}</p>}
          <button className="submit">Log in</button>
        </form>
      </main>
    )
  }

  async function penalise(id: string, value: boolean) {
    if (await call({ action: 'penalty', entry_id: id, value })) load()
  }

  async function setPoints(value: number) {
    if (await call({ action: 'penalty_points', value })) load()
  }

  async function copy() {
    await navigator.clipboard.writeText(data!.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const teamName = (id: string) => data.entries.find(e => e.id === id)?.name.trim() ?? id
  return (
    <main className="mx-auto w-full max-w-xl space-y-3 px-4 py-4">
      <h1 className="text-2xl font-bold">Admin — delete submissions</h1>
      {err && <p role="alert" className="text-sm text-red-400">{err}</p>}
      <section className="card">
        <h2 className="card-title"><span>Result code</span></h2>
        <code className="block break-all border border-[color:var(--line)] bg-[color:var(--bg)] p-3 font-mono text-sm text-[color:var(--gold)]">
          {data.code}
        </code>
        <div className="mt-3 flex gap-3">
          <button className="submit" onClick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
          <button className="label !text-[color:var(--text)] border border-[color:var(--line)] px-4" onClick={load}>
            Refresh
          </button>
        </div>
      </section>
      <section className="card">
        <h2 className="card-title"><span>Time penalty</span><span className="tag">−{data.penalty_points}</span></h2>
        <label className="mb-3 flex items-center justify-between gap-3 text-sm">
          <span>Points deducted (same for every penalised byte)</span>
          <input type="number" min={0} max={100} step={1} inputMode="numeric" className="w-20 !py-1 text-right"
            key={data.penalty_points} defaultValue={data.penalty_points}
            onBlur={ev => {
              const v = Math.abs(Math.round(Number(ev.target.value))) // "-3" means 3 points off
              if (Number.isFinite(v) && v <= 100 && v !== data.penalty_points) setPoints(v)
              else ev.target.value = String(data.penalty_points)
            }} />
        </label>
        <ul className="space-y-1.5 text-sm">
          {data.entries.map(e => (
            <li key={e.id}>
              <label className="flex items-center justify-between gap-3">
                <span>{e.name.trim()}</span>
                <input type="checkbox" className="h-5 w-5" checked={!!e.time_penalty}
                  onChange={ev => penalise(e.id, ev.target.checked)} />
              </label>
            </li>
          ))}
        </ul>
      </section>
      {JUDGE_NAMES.map((name, i) => {
        const j = i + 1
        const subs = data.submissions.filter(s => s.judge_number === j)
        return (
          <section key={j} className="card">
            <h2 className="card-title">
              <span>J{j}: {name}</span><span className="tag">{subs.length}</span>
            </h2>
            {subs.length === 0 && <p className="text-sm text-[color:var(--muted)]">No submissions</p>}
            <ul className="space-y-1.5 text-sm">
              {subs.map(s => (
                <li key={s.entry_id} className="flex items-center justify-between gap-3">
                  <span>{teamName(s.entry_id)}</span>
                  <button onClick={() => del(j, s.entry_id, `J${j}'s submission for ${teamName(s.entry_id)}`)}
                    className="label text-red-400 underline">Delete</button>
                </li>
              ))}
            </ul>
            {subs.length > 0 && (
              <button onClick={() => del(j, undefined, `ALL ${subs.length} submissions by J${j}`)}
                className="label mt-3 border border-red-400 px-3 py-2 text-red-400">
                Delete all by J{j}
              </button>
            )}
          </section>
        )
      })}
    </main>
  )
}
