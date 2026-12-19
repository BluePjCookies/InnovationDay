'use client'
import { useState, useEffect, useCallback, FormEvent, CSSProperties } from 'react'
import Link from 'next/link'
import { BYTE_TITLES, JUDGE_NAMES as JUDGES, LEVELS, GROUPS, ALL } from '@/lib/criteria'

type Entry = { id: string; name: string }


export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [scores, setScores] = useState<Record<string, number>>({})
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string[]>([]) // byte ids this judge has already submitted
  // ponytail: login kept in localStorage (code re-checked server-side on every submit); no sessions/cookies
  const [auth, setAuth] = useState<{ code: string; judge: number } | null | undefined>(undefined)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    try { setAuth(JSON.parse(localStorage.getItem('judge-auth') ?? 'null')) } catch { setAuth(null) }
  }, [])
  function logout() { localStorage.removeItem('judge-auth'); setAuth(null); setStatus(null) }

  useEffect(() => {
    fetch('/api/entries')
      .then(async r => {
        const d = await r.json()
        if (!r.ok) throw new Error(d.error)
        setEntries(d)
      })
      .catch(err => setStatus({ ok: false, msg: `Could not load teams: ${err.message}` }))
  }, [])

  const judge = auth ? auth.judge : null
  const loadDone = useCallback(() => {
    if (judge === null) return
    fetch('/api/results').then(r => r.json()).then(d =>
      setDone((d.submissions ?? []).filter((s: { judge_number: number }) => s.judge_number === judge)
        .map((s: { entry_id: string }) => s.entry_id))
    ).catch(() => {}) // ponytail: on failure the server's 409 + overwrite popup still guards duplicates
  }, [judge])
  useEffect(loadDone, [loadDone])

  const answered = Object.keys(scores).length
  const total = ALL.reduce((t, i) => t + ((scores[i.key] ?? 0) / 4) * i.w, 0)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget // not available after the await
    const f = Object.fromEntries(new FormData(form))

    setBusy(true)
    try {
      const send = (overwrite: boolean) => fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, ...auth, judge_number: auth!.judge, ...scores, overwrite }),
      })
      let res = await send(false)
      // already scored this byte: ask before replacing the earlier scores
      if (res.status === 409 && confirm('You have already submitted scores for this byte. Replace your earlier scores with these?')) {
        res = await send(true)
      } else if (res.status === 409) {
        setBusy(false)
        return setStatus({ ok: false, msg: 'Not submitted — your earlier scores were kept.' })
      }
      const data = await res.json()
      if (res.ok) {
        form.reset() // clear only on success so a failed submit doesn't lose the judge's work
        setScores({})
        loadDone()
        setStatus({ ok: true, msg: 'Score submitted. Thank you.' })
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        setStatus({ ok: false, msg: data.error })
        if (res.status === 401) logout() // code was changed server-side: log in again
      }
    } catch {
      setStatus({ ok: false, msg: 'Network error — please try again.' })
    }
    setBusy(false)
  }

  if (auth === undefined) return null
  if (!auth) return <Login onDone={a => { localStorage.setItem('judge-auth', JSON.stringify(a)); setAuth(a) }} />

  return (
    <>
      <header className="appbar px-4 py-3">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div>
            <p className="label !text-[color:var(--orange)]">Judging portal</p>
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">Innovation Day</h1>
            <p className="mt-0.5 text-xs leading-tight text-[color:var(--muted)]">
              Burning bright, igniting change, illuminating the way.
            </p>
          </div>
          <Link href="/results" className="label !text-[color:var(--text)] border border-[color:var(--line)] px-3 py-2">
            Results
          </Link>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-xl flex-1 px-4 pb-6 pt-4">
        <form onSubmit={submit} className="space-y-3">
          <section className="card grid gap-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span><b>J{auth.judge}</b>: {JUDGES[auth.judge - 1]}</span>
              <button type="button" onClick={logout} className="label underline">Log out</button>
            </div>
            <label className="field"><span className="label">Byte (team)</span>
              <select name="entry_id" required defaultValue="">
                <option value="" disabled>Select…</option>
                {entries.filter(en => !done.includes(en.id)).map(en => <option key={en.id} value={en.id}>{en.name.trim()}: {BYTE_TITLES[en.name.match(/\d+/)?.[0] ?? ''] ?? ''}</option>)}
              </select>
            </label>
          </section>

          {GROUPS.map(g => (
            <section key={g.title} className="card">
              <h2 className="card-title">
                <span>{g.title}</span><span className="tag">{g.weight}%</span>
              </h2>
              <div className="space-y-4">
                {g.items.map(i => (
                  <fieldset key={i.key}>
                    <legend className="mb-1.5 text-base font-medium">
                      {i.label} <span className="weight">· {i.w}%</span>
                    </legend>
                    <div className="grid grid-cols-4 gap-1.5">
                      {LEVELS.map((lvl, idx) => (
                        <label key={lvl} className="level">
                          <input type="radio" name={i.key} required className="sr-only"
                            checked={scores[i.key] === idx + 1}
                            onChange={() => setScores(s => ({ ...s, [i.key]: idx + 1 }))} />
                          <span className="n">{idx + 1}</span>
                          <span className="t">{lvl}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>
            </section>
          ))}

          <section className="card">
            <label className="field"><span className="label">Comments</span>
              <textarea name="comments" rows={3} placeholder="Optional feedback for the team" />
            </label>
          </section>

          <div className="actionbar sticky bottom-0 z-20 -mx-4 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
            {status && (
              <p role="status" className={`mb-2 text-center text-sm font-medium ${status.ok ? 'text-[color:var(--gold)]' : 'text-red-400'}`}>
                {status.msg}
              </p>
            )}
            <div className="mx-auto flex max-w-xl items-center gap-4">
              <Torch progress={answered / ALL.length} />
              <div className="flex-1">
                <div className="label">{answered}/{ALL.length} scored</div>
                <div className="text-3xl font-bold leading-none tabular-nums text-[color:var(--orange)]">
                  {total.toFixed(1)}<span className="ml-1 text-sm font-medium text-[color:var(--muted)]">/ 100</span>
                </div>
              </div>
              <button disabled={busy} className="submit">{busy ? 'Sending…' : 'Submit'}</button>
            </div>
          </div>
        </form>
        <Link href="/results" className="mt-4 block rounded-lg border border-[color:var(--orange)] p-3 text-center font-semibold text-[color:var(--orange)]">
          View results →
        </Link>
      </main>
    </>
  )
}

// Line-style torch; the flame grows and brightens as more criteria are scored.
function Torch({ progress }: { progress: number }) {
  return (
    <svg className="torch" viewBox="0 0 32 56" aria-hidden style={{ '--p': progress } as CSSProperties}>
      <defs>
        <linearGradient id="fire" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff7900" /><stop offset="1" stopColor="#ffb02e" />
        </linearGradient>
      </defs>
      <path className="torch-flame" fill="url(#fire)"
        d="M16 2c1.2 6-3 8.5-5.6 12.6C8.2 18 8 20.4 9 23.2c1 2.6 3.8 4.3 7 4.3s6-1.7 7-4.3c1-2.8.8-5.2-1.4-8.6-.6 2-1.6 3-2.8 3.6.8-5.2-.4-10-2.8-16.2Z" />
      <g fill="none" stroke="#a0a0a0" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M8 28h16l-3 8H11z" />
        <rect x="13" y="36" width="6" height="18" />
      </g>
    </svg>
  )
}

function Login({ onDone }: { onDone: (a: { code: string; judge: number }) => void }) {
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  async function go(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
    setBusy(true); setErr('')
    try {
      const res = await fetch('/api/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: f.code }),
      })
      if (res.ok) return onDone({ code: f.code, judge: Number(f.judge_number) })
      setErr((await res.json()).error)
    } catch { setErr('Network error — please try again.') }
    setBusy(false)
  }
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-4">
      <p className="label !text-[color:var(--orange)]">Judging portal</p>
      <h1 className="mb-4 text-2xl font-bold">Innovation Day — Judge login</h1>
      <form onSubmit={go} className="card grid gap-3">
        <label className="field"><span className="label">Access code</span>
          <input name="code" type="password" required />
        </label>
        <label className="field"><span className="label">Judge</span>
          <select name="judge_number" required defaultValue="">
            <option value="" disabled>Select your name…</option>
            {JUDGES.map((j, i) => <option key={i} value={i + 1}>J{i + 1}: {j}</option>)}
          </select>
        </label>
        {err && <p role="alert" className="text-sm font-medium text-red-400">{err}</p>}
        <button disabled={busy} className="submit">{busy ? 'Checking…' : 'Log in'}</button>
      </form>
    </main>
  )
}
