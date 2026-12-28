import { useEffect, useMemo, useState } from 'react'
import { analyzeRequest, buildBrief, type AnalysisResult, type Finding } from './engine'

const SAMPLES: Record<string, string> = {
  'Bakery website':
    'Hi, I need a modern website for my bakery soon. It should look premium and have online ordering and a contact form. Budget is flexible. Please make it user-friendly and attractive, like Amazon but simple.',
  'Startup logo':
    'Hello, we need a good logo for our startup ASAP. Something clean and professional, maybe a few options. We will provide the company name. It should work on Instagram posts etc.',
  'Clear brief':
    'We need a 5 page website with a contact form for our customers. Budget is ₹40,000. We will provide the content and photos. Our brand colours and logo are ready. Please deliver by 10 March. I will approve the final version. Two revisions included. It is done when the site can go live on our domain hosting.',
}

function FindingList({ title, items, empty, tone }: {
  title: string; items: Finding[]; empty: string; tone: string
}) {
  return (
    <section aria-label={title} className="rounded-2xl border border-pink-200 bg-white p-5">
      <h3 className="flex items-center justify-between text-base font-bold text-pink-950">
        <span>{title}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-sm font-bold text-white ${tone}`}>{items.length}</span>
      </h3>
      <ul className="mt-3 space-y-2.5 text-sm text-pink-950">
        {items.length === 0 && <li className="text-pink-900/60">{empty}</li>}
        {items.map((item, i) => (
          <li key={i}>
            <span className="font-medium">{item.label}</span>
            {item.evidence && (
              <span className="mt-0.5 block text-[13px] italic text-pink-900/60">{item.evidence}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}


interface SavedBrief { id: number; title: string; request: string; brief: string; readiness: number; date: string }

export default function App() {
  const [request, setRequest] = useState(() => localStorage.getItem('briefready-draft') ?? '')
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [brief, setBrief] = useState('')
  const [checked, setChecked] = useState<Record<number, boolean>>({})
  const [notice, setNotice] = useState('')
  const [history, setHistory] = useState<SavedBrief[]>(() => {
    try { return JSON.parse(localStorage.getItem('briefready-history') ?? '[]') } catch { return [] }
  })

  useEffect(() => { localStorage.setItem('briefready-draft', request) }, [request])

  const questionsText = useMemo(
    () => (result ? result.questions.map((q, i) => `${i + 1}. ${q}`).join('\n') : ''),
    [result],
  )

  function run(text = request) {
    if (!text.trim()) { setNotice('Paste a client request first.'); return }
    const r = analyzeRequest(text)
    setResult(r)
    const newBrief = buildBrief(text, r)
    setBrief(newBrief)
    const entry: SavedBrief = {
      id: Date.now(),
      title: text.trim().slice(0, 60) + (text.trim().length > 60 ? '…' : ''),
      request: text, brief: newBrief, readiness: r.readiness,
      date: new Date().toLocaleString(),
    }
    setHistory((h) => {
      const next = [entry, ...h.filter((x) => x.request !== text)].slice(0, 10)
      localStorage.setItem('briefready-history', JSON.stringify(next))
      return next
    })
    setChecked({})
    setNotice('')
  }

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text)
      setNotice(`${label} copied — paste it anywhere.`)
    } catch {
      setNotice('Copy was blocked by the browser — select the text and copy manually.')
    }
  }

  function download() {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([brief], { type: 'text/markdown' }))
    a.download = 'briefready-brief.md'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  function clearAll() {
    setRequest(''); setResult(null); setBrief(''); setNotice('')
    localStorage.removeItem('briefready-draft')
  }

  return (
    <div className="min-h-screen bg-white text-pink-950">
      <header className="border-b border-pink-200">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div>
            <p className="text-xl font-extrabold tracking-tight">BriefReady</p>
            <p className="text-sm text-pink-900/60">Paste it. Review it. Build the right thing.</p>
          </div>
          <p className="hidden text-sm text-pink-900/60 sm:block">Solo project · Coding Ninjas</p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8">
        <h1 className="max-w-3xl text-3xl font-extrabold leading-tight sm:text-4xl">
          Turn a messy project request into a brief everyone agrees on.
        </h1>
        <p className="mt-3 max-w-3xl text-pink-900/70">
          BriefReady separates <strong>Confirmed</strong>, <strong>Unclear</strong> and{' '}
          <strong>Missing</strong> — quoting the client's own words. It never invents a
          requirement: if it isn't in the message, it says “to be confirmed”.
        </p>

        <section aria-label="Client request" className="mt-8 rounded-2xl border border-pink-200 p-5">
          <label htmlFor="request" className="text-sm font-bold uppercase tracking-wide text-pink-900/60">
            Client request
          </label>
          <textarea
            id="request"
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            rows={6}
            placeholder="Paste the client's chat or email here…"
            className="mt-2 w-full rounded-xl border border-pink-300 p-3 text-base outline-none focus:border-pink-600 focus:ring-2 focus:ring-pink-200"
          />
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button onClick={() => run()} className="rounded-full bg-pink-600 px-5 py-2.5 font-bold text-white hover:bg-pink-500">
              Review request
            </button>
            {Object.entries(SAMPLES).map(([name, text]) => (
              <button
                key={name}
                onClick={() => { setRequest(text); run(text) }}
                className="rounded-full border border-pink-300 px-4 py-2.5 text-sm font-medium hover:border-pink-600"
              >
                Try: {name}
              </button>
            ))}
            <button onClick={clearAll} className="rounded-full px-4 py-2.5 text-sm font-medium text-pink-900/60 hover:text-pink-950">
              Clear
            </button>
          </div>
          {notice && <p role="status" className="mt-3 text-sm font-medium text-pink-800">{notice}</p>}
        </section>

        {result && (
          <>
            <section aria-label="Brief readiness" className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl bg-pink-600 p-5 text-white">
              <p className="text-4xl font-extrabold">{result.readiness}%</p>
              <div>
                <p className="font-bold">Brief readiness</p>
                <p className="text-sm text-pink-100">
                  {result.confirmed.length} confirmed · {result.unclear.length} unclear ·{' '}
                  {result.missing.length} missing. Ask the questions below before starting work.
                </p>
              </div>
            </section>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              <FindingList title="✓ Confirmed" items={result.confirmed} empty="Nothing stated clearly yet." tone="bg-pink-600" />
              <FindingList title="? Unclear" items={result.unclear} empty="No vague words detected." tone="bg-pink-400" />
              <FindingList title="✕ Missing" items={result.missing} empty="All key decisions are covered." tone="bg-pink-800" />
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <section aria-label="Editable brief" className="rounded-2xl border border-pink-200 p-5">
                <h3 className="text-base font-bold">Editable brief</h3>
                <p className="mt-1 text-sm text-pink-900/60">Built only from confirmed details. Edit freely.</p>
                <textarea
                  aria-label="Editable brief text"
                  value={brief}
                  onChange={(e) => setBrief(e.target.value)}
                  rows={16}
                  className="mt-3 w-full rounded-xl border border-pink-300 p-3 font-mono text-[13px] leading-relaxed outline-none focus:border-pink-600"
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => copy(brief, 'Brief')} className="rounded-full bg-pink-600 px-4 py-2 text-sm font-bold text-white hover:bg-pink-500">
                    Copy brief
                  </button>
                  <button onClick={download} className="rounded-full border border-pink-300 px-4 py-2 text-sm font-medium hover:border-pink-600">
                    Download .md
                  </button>
                  <button onClick={() => window.print()} className="rounded-full border border-pink-300 px-4 py-2 text-sm font-medium hover:border-pink-600">
                    Print / Save PDF
                  </button>
                </div>
              </section>

              <div className="space-y-4">
                <section aria-label="Deliverables checklist" className="rounded-2xl border border-pink-200 p-5">
                  <h3 className="text-base font-bold">Deliverables checklist</h3>
                  <ul className="mt-3 space-y-2 text-sm">
                    {result.confirmed.length === 0 && (
                      <li className="text-pink-900/60">No confirmed deliverables yet — ask first, build later.</li>
                    )}
                    {result.confirmed.map((c, i) => (
                      <li key={i} className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={!!checked[i]}
                          onChange={(e) => setChecked({ ...checked, [i]: e.target.checked })}
                          className="h-4 w-4 accent-pink-600"
                        />
                        <span className={checked[i] ? 'text-pink-900/40 line-through' : ''}>{c.label}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section aria-label="Questions for the client" className="rounded-2xl border border-pink-200 p-5">
                  <h3 className="text-base font-bold">Questions for the client</h3>
                  <p className="mt-1 text-sm text-pink-900/60">Prioritised — copy and send as-is.</p>
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-pink-950">
                    {result.questions.map((q, i) => <li key={i}>{q}</li>)}
                    {result.questions.length === 0 && (
                      <li className="list-none text-pink-900/60">No questions needed — this brief is ready.</li>
                    )}
                  </ol>
                  <button
                    onClick={() => copy(questionsText, 'Questions')}
                    className="mt-4 rounded-full bg-pink-600 px-4 py-2 text-sm font-bold text-white hover:bg-pink-500"
                  >
                    Copy questions
                  </button>
                </section>
              </div>
            </div>
          </>
        )}


        {history.length > 0 && (
          <section aria-label="Saved briefs" className="mt-10 rounded-2xl border border-pink-200 p-5 print:hidden">
            <h3 className="text-base font-bold">Saved briefs</h3>
            <p className="mt-1 text-sm text-pink-900/60">Your last {history.length} reviewed request{history.length > 1 ? 's' : ''} — reopen any brief, no re-pasting.</p>
            <ul className="mt-4 space-y-2">
              {history.map((h) => (
                <li key={h.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-pink-100 px-4 py-3">
                  <span className="rounded-full bg-pink-600 px-2.5 py-0.5 text-xs font-bold text-white">{h.readiness}%</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{h.title}</span>
                    <span className="block text-xs text-pink-900/50">{h.date}</span>
                  </span>
                  <button
                    onClick={() => { setRequest(h.request); const r = analyzeRequest(h.request); setResult(r); setBrief(h.brief); setChecked({}) }}
                    className="rounded-full border border-pink-300 px-3 py-1.5 text-sm font-bold text-pink-700 hover:border-pink-600"
                  >
                    Open
                  </button>
                  <button
                    onClick={() => setHistory((prev) => { const next = prev.filter((x) => x.id !== h.id); localStorage.setItem('briefready-history', JSON.stringify(next)); return next })}
                    className="rounded-full px-3 py-1.5 text-sm font-medium text-pink-900/50 hover:text-pink-700"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="mt-12 border-t border-pink-200 pt-5 text-sm text-pink-900/60">
          BriefReady runs entirely in your browser — requests are never uploaded.
          Built solo by Ayush Barne · Team Coding Ninjas · DY Patil Institute of Technology, Pimpri.
        </footer>
      </main>
    </div>
  )
}
