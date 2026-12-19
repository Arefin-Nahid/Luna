import { Card, PageHeader } from '../components/ui'
import { CONTENT_REVIEWED } from '../content/education'
import { MEDICAL_DISCLAIMER } from '../content/labels'

export default function About() {
  return (
    <div>
      <PageHeader title="About & medical disclaimer" subtitle="Made with care, as a personal gift." />
      <div className="space-y-5">
        <Card className="bg-champagne/30"><h2 className="font-display text-xl">Medical disclaimer</h2><p className="mt-2">{MEDICAL_DISCLAIMER}</p>
          <p className="mt-3 text-sm">If you have concerns about your health, bleeding, pain, or possible pregnancy, please speak to a healthcare professional. In an emergency, contact your local emergency services.</p></Card>
        <Card><h2 className="font-display text-xl">How Luna’s estimates work</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5 text-sm text-charcoal/80">
            <li>Cycle length is measured from the first day of one period to the first day of the next, using only what you have recorded.</li>
            <li>Predictions use the middle value of your most recent cycles, and ranges widen when your cycles vary or when there is little data.</li>
            <li>Ovulation is estimated by counting back about 14 days from the predicted next period. Real ovulation timing differs between people and between cycles.</li>
            <li>Luna never marks days as “safe”, never diagnoses conditions, and cannot prevent pregnancy.</li>
          </ul></Card>
        <Card><h2 className="font-display text-xl">Sources</h2>
          <p className="mt-2 text-sm text-charcoal/80">Educational content draws on guidance from the World Health Organization (WHO), the American College of Obstetricians and Gynecologists (ACOG), the NHS, and the US Centers for Disease Control and Prevention (CDC). Each article lists its sources. Content last reviewed {CONTENT_REVIEWED}.</p></Card>
      </div>
    </div>
  )
}
