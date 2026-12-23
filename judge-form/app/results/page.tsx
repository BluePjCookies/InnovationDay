'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { JUDGE_NAMES, GROUPS, ALL } from '@/lib/criteria'

type Row = { id: string; byte: string; name: string; judges: number; avg: number; penalty: number }
type Sub = { entry_id: string; judge_number: number; comments: string | null } & Record<string, number | string | null>

const JUDGES = JUDGE_NAMES.map((_, i) => i + 1)
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const fmt = (n: number | null, d = 1) => (n === null ? '–' : n.toFixed(d))
// weighted score out of 100 for one submission
const weighted = (s: Sub) => ALL.reduce((t, c) => t + ((s[c.key] as number) / 4) * c.w, 0)

export default function Results() {
  const publicView = usePathname() === '/view' // /view is for the audience: no link into the judging portal
  const [data, setData] = useState<{ rows: Row[]; submissions: Sub[] } | null>(null)
  const [error, setError] = useState('')
  const [tick, setTick] = useState(0) // bump to refresh
  const [detailed, setDetailed] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/results')
      .then(async r => {
        const d = await r.json()
        if (!r.ok) throw new Error(d.error)
        setError('')
        setData(d)
      })
      .catch(err => setError(err.message))
  }, [tick])

  const selected = data?.rows.find(r => r.id === picked) ?? data?.rows[0]
  const subs = data && selected ? data.submissions.filter(s => s.entry_id === selected.id) : []
  const bySub = (j: number) => subs.find(s => s.judge_number === j)

  return (
    <>
      <header className="appbar px-4 py-3">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div>
            <p className="label !text-[color:var(--orange)]">Innovation Day</p>
            <h1 className="text-xl font-bold leading-tight sm:text-2xl">Results</h1>
          </div>
          {!publicView && (
            <Link href="/" className="label !text-[color:var(--text)] border border-[color:var(--line)] px-3 py-2">
              Back
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 space-y-3 px-4 py-4">
        {error && <p className="text-sm text-red-400">{error}</p>}
        {!data && !error && <p className="label">Loading…</p>}

        {data && (
          <>
            <section className="card">
              <h2 className="card-title"><span>Scoreboard</span><span className="tag">Avg / 100</span></h2>
              <table className="w-full text-left">
                <thead>
                  <tr className="label">
                    <th className="pb-2 font-semibold">Byte</th>
                    <th className="pb-2 font-semibold">Team</th>
                    <th className="pb-2 text-right font-semibold">Judges</th>
                    <th className="pb-2 text-right font-semibold">Avg</th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map(r => (
                    <tr key={r.byte} className="border-t border-[color:var(--line)]">
                      <td className="py-2.5 font-bold text-[color:var(--orange)]">{r.byte}</td>
                      <td className="py-2.5">{r.name}</td>
                      <td className="py-2.5 text-right tabular-nums">{r.judges}/{JUDGES.length}</td>
                      <td className="py-2.5 text-right text-lg font-bold tabular-nums">{r.avg.toFixed(1)}{r.penalty > 0 && <span className="ml-1 text-xs font-medium text-red-400">−{r.penalty}</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <button className="label !text-[color:var(--text)] border border-[color:var(--line)] px-4 py-2"
              onClick={() => setTick(t => t + 1)}>
              Refresh
            </button>

            <div className="toggle">
              <span>Judges&apos; detailed scores</span>
              <button className={`btn-sm ${detailed ? 'btn-sm-on' : ''}`} aria-expanded={detailed}
                onClick={() => setDetailed(d => !d)}>
                {detailed ? 'Hide' : 'Show'}
              </button>
            </div>

            {detailed && selected && (
              <section className="card">
                <div className="mb-3 flex gap-1.5 overflow-x-auto">
                  {data.rows.map(r => (
                    <button key={r.id} onClick={() => setPicked(r.id)}
                      className={`chip ${r.id === selected.id ? 'chip-on' : ''}`}>
                      {r.byte}
                    </button>
                  ))}
                </div>
                <h2 className="card-title">
                  <span>{selected.name}</span><span className="tag">{subs.length}/{JUDGES.length} judges</span>
                </h2>

                <div className="-mx-1 overflow-x-auto">
                  <table className="detail w-full">
                    <thead>
                      <tr className="label">
                        <th className="text-left">Criterion</th>
                        {JUDGES.map(j => <th key={j}>J{j}</th>)}
                        <th className="!text-[color:var(--orange)]">Avg</th>
                      </tr>
                    </thead>
                    <tbody>
                      {GROUPS.map(g => (
                        <FragmentRows key={g.title} title={g.title} weight={g.weight}>
                          {g.items.map(c => {
                            const vals = subs.map(s => s[c.key] as number)
                            return (
                              <tr key={c.key}>
                                <td className="text-left">{c.label}</td>
                                {JUDGES.map(j => <td key={j} className="tabular-nums">{bySub(j)?.[c.key] ?? '–'}</td>)}
                                <td className="avg tabular-nums">{fmt(mean(vals))}</td>
                              </tr>
                            )
                          })}
                        </FragmentRows>
                      ))}
                      <tr className="total">
                        <td className="text-left">Total / 100</td>
                        {JUDGES.map(j => {
                          const s = bySub(j)
                          return <td key={j} className="tabular-nums">{s ? fmt(weighted(s), 0) : '–'}</td>
                        })}
                        <td className="avg tabular-nums">{fmt(mean(subs.map(weighted)))}</td>
                      </tr>
                      {selected.penalty > 0 && (
                        <tr className="total">
                          <td className="text-left text-red-400" colSpan={JUDGES.length + 1}>Time penalty −{selected.penalty} → final</td>
                          <td className="avg tabular-nums">{selected.avg.toFixed(1)}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 space-y-2 text-sm">
                  {JUDGE_NAMES.map((n, i) => {
                    const c = bySub(i + 1)?.comments
                    return (
                      <div key={n} className="border-l-2 border-[color:var(--orange)] pl-3">
                        <b className="text-[color:var(--orange)]">J{i + 1}</b>: {n}
                        <p className={c ? '' : 'text-[color:var(--muted)]'}>{c || 'No comment'}</p>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </>
  )
}

// A group heading row followed by its criterion rows.
function FragmentRows({ title, weight, children }: { title: string; weight: number; children: React.ReactNode }) {
  return (
    <>
      <tr className="group">
        <td colSpan={JUDGES.length + 2} className="text-left">{title} · {weight}%</td>
      </tr>
      {children}
    </>
  )
}
