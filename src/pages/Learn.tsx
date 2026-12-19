import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { ARTICLES, CONTENT_REVIEWED } from '../content/education'
import { Card, Chip, Notice, PageHeader } from '../components/ui'

const CATS = ['All', 'Cycle basics', 'Fertility', 'Reproductive Health & Protection', 'Care'] as const

export default function Learn() {
  const [cat, setCat] = useState<(typeof CATS)[number]>('All')
  const list = ARTICLES.filter((a) => cat === 'All' || a.category === cat)
  return (
    <div>
      <PageHeader title="Learn" subtitle="Clear, kind, evidence-based information about your body." />
      <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Topic">{CATS.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div>
      {(cat === 'All' || cat === 'Reproductive Health & Protection') && (
        <div className="mb-5"><Notice tone="warn"><strong>Reproductive Health &amp; Protection.</strong> Factual and non-judgemental information. It is general education, not personal medical advice. A clinician or sexual health service can advise on what is right for you.</Notice></div>
      )}
      <div className="space-y-3">
        {list.map((a) => (
          <Card key={a.id} className="!p-0">
            <details className="group">
              <summary className="cursor-pointer list-none p-5 focus-visible:outline-2 focus-visible:outline-lavender">
                <p className="text-xs uppercase tracking-wider text-lavender">{a.category}</p>
                <h2 className="mt-1 font-display text-xl">{a.title}</h2>
                <p className="mt-1 text-sm text-charcoal/65">{a.summary}</p>
              </summary>
              <div className="space-y-3 border-t border-line p-5 text-sm leading-relaxed text-charcoal/85">
                {a.body.map((p, i) => <p key={i}>{p}</p>)}
                <div className="pt-2"><p className="mb-1 text-xs font-medium text-charcoal/60">Sources</p>
                  <ul className="space-y-1">{a.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary underline">{s.label}<ExternalLink size={12} /></a></li>)}</ul></div>
              </div>
            </details>
          </Card>
        ))}
      </div>
      <p className="mt-6 text-xs text-charcoal/55">Content last reviewed {CONTENT_REVIEWED}. Guidance changes over time, so always follow the latest advice from your healthcare provider.</p>
    </div>
  )
}
