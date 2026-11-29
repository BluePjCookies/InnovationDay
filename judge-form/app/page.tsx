'use client'
import { useState, useEffect, FormEvent, CSSProperties } from 'react'

type Entry = { id: string; name: string }

const LEVELS = ['Emerging', 'Developing', 'Competent', 'Exemplary']

const GROUPS = [
  { title: 'Functionality', weight: 45, items: [
    { key: 'implemented_features', label: 'Implemented features', w: 15 },
    { key: 'ease_of_use', label: 'Ease of use', w: 15 },
    { key: 'innovation', label: 'Innovation & originality', w: 15 },
  ]},
  { title: 'Practicality', weight: 30, items: [
    { key: 'relevance', label: 'Relevance to problem statement', w: 15 },
    { key: 'feasibility', label: 'Feasibility', w: 15 },
  ]},
  { title: 'Pitching', weight: 20, items: [
    { key: 'slides', label: 'Slides', w: 4 },
    { key: 'poster', label: 'Poster', w: 4 },
    { key: 'presentation', label: 'Presentation', w: 4 },
    { key: 'demonstration', label: 'Demonstration', w: 4 },
    { key: 'qna', label: 'Q&A', w: 4 },
  ]},
  { title: 'Technical merit', weight: 5, items: [
    { key: 'technical_merit', label: 'Technical merit', w: 5 },
  ]},
]
const ALL = GROUPS.flatMap(g => g.items)

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [scores, setScores] = useState<Record<string, number>>({})
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/api/entries').then(r => r.json()).then(setEntries)
  }, [])

  const answered = Object.keys(scores).length
  const total = ALL.reduce((t, i) => t + ((scores[i.key] ?? 0) / 4) * i.w, 0)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    const form = e.currentTarget // not available after the await
    const f = Object.fromEntries(new FormData(form))
    try {
      const res = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, judge_number: Number(f.judge_number), ...scores }),
      })
      const data = await res.json()
      if (res.ok) {
        form.reset() // clear only on success so a failed submit doesn't lose the judge's work
        setScores({})
        setStatus({ ok: true, msg: 'Score submitted. Thank you.' })
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        setStatus({ ok: false, msg: data.error })
      }
    } catch {
      setStatus({ ok: false, msg: 'Network error — please try again.' })
    }
    setBusy(false)
  }

  return (
    <>
      <header className="appbar px-4 py-3">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div>
            <p className="label !text-[color:var(--orange)]">Judging portal</p>
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">Innovation Day</h1>
          </div>
          <p className="max-w-[9.5rem] text-right text-xs leading-tight text-[color:var(--muted)]">
            Burning bright, igniting change, illuminating the way.
          </p>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-xl flex-1 px-4 pb-6 pt-4">
        <form onSubmit={submit} className="space-y-3">
          <section className="card grid gap-3">
            <label className="field"><span className="label">Access code</span>
              <input name="code" type="password" required />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="field"><span className="label">Judge</span>
                <select name="judge_number" required defaultValue="">
                  <option value="" disabled>Select…</option>
                  {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>Judge {n}</option>)}
                </select>
              </label>
              <label className="field"><span className="label">Byte (team)</span>
                <select name="entry_id" required defaultValue="">
                  <option value="" disabled>Select…</option>
                  {entries.map(en => <option key={en.id} value={en.id}>{en.name}</option>)}
                </select>
              </label>
            </div>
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
