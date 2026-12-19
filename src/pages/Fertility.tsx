import { Link } from 'react-router-dom'
import { useData } from '../context/DataContext'
import { useCycleState } from '../hooks'
import { Card, Empty, Notice, PageHeader } from '../components/ui'
import { cycleStats, historicalOvulation } from '../engine/cycle'
import { formatDate } from '../engine/dates'

const badge = { low: 'bg-champagne/70', moderate: 'bg-lavender/30', good: 'bg-sage/40' }

export default function Fertility() {
  const { periods } = useData()
  const { pred } = useCycleState()
  const stats = cycleStats(periods)
  const hist = historicalOvulation(periods).slice(-8).reverse()
  const full = { day: 'numeric', month: 'short', year: 'numeric' } as const

  return (
    <div>
      <PageHeader title="Ovulation & fertility insights" subtitle="Understanding your body, with every date honestly labelled as an estimate." />
      <div className="mb-5"><Notice tone="warn">Calendar-based estimates cannot confirm that ovulation has happened, and they cannot tell you which days are “safe”. Luna can’t prevent pregnancy. See <Link className="underline" to="/app/learn">Reproductive Health &amp; Protection</Link>.</Notice></div>

      {!pred ? <Empty title="Not enough information yet" text="Log your most recent period and Luna will begin estimating." /> : (
        <div className="grid gap-5 md:grid-cols-2">
          <Card>
            <div className="flex items-center justify-between"><h2 className="font-display text-2xl">Current estimates</h2>
              <span className={`rounded-full px-3 py-1 text-xs ${badge[pred.confidence]}`}>{pred.confidence} confidence</span></div>
            <dl className="mt-4 space-y-4 text-sm">
              <div><dt className="text-charcoal/60">Estimated next period</dt><dd className="text-lg">{formatDate(pred.nextPeriodStart, full)}</dd><dd className="text-xs text-charcoal/60">plausibly {formatDate(pred.nextPeriodRange[0])} – {formatDate(pred.nextPeriodRange[1])}</dd></div>
              <div><dt className="text-charcoal/60">Estimated ovulation</dt><dd className="text-lg">around {formatDate(pred.ovulation, full)}</dd><dd className="text-xs text-charcoal/60">could fall anywhere between {formatDate(pred.ovulationRange[0])} and {formatDate(pred.ovulationRange[1])}</dd></div>
              <div><dt className="text-charcoal/60">Estimated fertile window</dt><dd className="text-lg">{formatDate(pred.fertileWindow[0])} – {formatDate(pred.fertileWindow[1])}</dd><dd className="text-xs text-charcoal/60">Pregnancy can also happen outside this window.</dd></div>
            </dl>
            <p className="mt-4 text-sm text-charcoal/70">
              {pred.usedDefaults ? 'You have fewer than two recorded cycles, so Luna is using the starting values you gave it. Treat these dates as rough.'
                : `Based on your last ${pred.basedOnCycles} recorded cycles (typical length ${pred.expectedCycleLength} days, estimates widened by \u00b1${pred.uncertaintyDays} days to reflect how much your cycles vary).`}
            </p>
          </Card>

          <Card>
            <h2 className="font-display text-2xl">How Luna estimates</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-charcoal/80">
              <li>Ovulation commonly happens about 12–14 days <em>before</em> the next period, not on a fixed cycle day, so Luna counts back from your predicted next period.</li>
              <li>It uses your own recorded cycle lengths rather than assuming 28 days.</li>
              <li>The fertile window covers about five days before ovulation (sperm survival) through the day after (egg viability).</li>
              <li>The more cycles you record, the narrower and more reliable the ranges become.</li>
            </ul>
          </Card>

          <Card>
            <h2 className="font-display text-2xl">Cycle variability</h2>
            {stats.count < 2 ? <p className="mt-3 text-sm text-charcoal/65">Variability appears after at least two completed cycles.</p> : (
              <dl className="mt-3 grid grid-cols-3 gap-3 text-center text-sm">
                <div className="rounded-2xl bg-blush/60 p-3"><dt className="text-xs text-charcoal/60">Average</dt><dd className="font-display text-xl">{stats.mean!.toFixed(1)}</dd></div>
                <div className="rounded-2xl bg-blush/60 p-3"><dt className="text-xs text-charcoal/60">Range</dt><dd className="font-display text-xl">{stats.min}–{stats.max}</dd></div>
                <div className="rounded-2xl bg-blush/60 p-3"><dt className="text-xs text-charcoal/60">Std. dev.</dt><dd className="font-display text-xl">{stats.sd!.toFixed(1)}</dd></div>
              </dl>)}
            <p className="mt-3 text-xs text-charcoal/60">Larger swings make any calendar estimate less certain, which is why Luna widens its ranges.</p>
          </Card>

          <Card>
            <h2 className="font-display text-2xl">Past ovulation estimates</h2>
            <p className="mt-1 text-xs text-charcoal/60">Worked out in hindsight from when each next period actually began. Still estimates.</p>
            {!hist.length ? <p className="mt-3 text-sm text-charcoal/65">Appears once you have two logged periods.</p> : (
              <ul className="mt-3 divide-y divide-blush text-sm">{hist.map((h) => <li key={h.cycleStart} className="flex justify-between py-2"><span>Cycle of {formatDate(h.cycleStart)} ({h.length} days)</span><span>≈ {formatDate(h.ovulation)}</span></li>)}</ul>)}
          </Card>

          <Card className="md:col-span-2">
            <h2 className="font-display text-2xl">Ways to confirm ovulation</h2>
            <div className="mt-3 grid gap-4 text-sm text-charcoal/80 sm:grid-cols-3">
              <p><strong>Ovulation predictor kits.</strong> Urine tests that detect the LH surge, which usually comes about a day or two before ovulation.</p>
              <p><strong>Basal body temperature.</strong> A small, sustained rise after ovulation. It confirms ovulation in hindsight rather than predicting it.</p>
              <p><strong>Cervical mucus.</strong> Many people notice clearer, stretchier mucus near ovulation, though it is not reliable for everyone.</p>
            </div>
            <p className="mt-3 text-xs text-charcoal/60">If you’re trying to conceive or have concerns about ovulation, a healthcare professional can help.</p>
          </Card>
        </div>
      )}
    </div>
  )
}
