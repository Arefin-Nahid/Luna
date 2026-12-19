export const SYMPTOMS: { id: string; label: string }[] = [
  { id: 'cramps', label: 'Cramps' }, { id: 'headache', label: 'Headache' },
  { id: 'bloating', label: 'Bloating' }, { id: 'fatigue', label: 'Fatigue' },
  { id: 'breast-tenderness', label: 'Breast tenderness' }, { id: 'acne', label: 'Acne' },
  { id: 'back-pain', label: 'Back pain' }, { id: 'nausea', label: 'Nausea' },
]
export const MOODS: { id: string; label: string }[] = [
  { id: 'happy', label: 'Happy' }, { id: 'calm', label: 'Calm' }, { id: 'energetic', label: 'Energetic' },
  { id: 'anxious', label: 'Anxious' }, { id: 'irritated', label: 'Irritated' }, { id: 'sad', label: 'Sad' },
  { id: 'stressed', label: 'Stressed' }, { id: 'emotional', label: 'Emotional' },
]
const map = new Map([...SYMPTOMS, ...MOODS].map((x) => [x.id, x.label]))
/** Custom items are stored by their own text. */
export const labelOf = (id: string) => map.get(id) ?? id

export const PHASE_INFO = {
  menstrual: {
    name: 'Menstrual phase',
    blurb: 'The uterine lining sheds, which is the bleeding of a period. Hormone levels (estrogen and progesterone) are at their lowest. Some people feel tired or crampy; others feel completely fine.',
  },
  follicular: {
    name: 'Follicular phase',
    blurb: 'Follicles in the ovaries mature and estrogen rises, while the uterine lining rebuilds. Many people notice more energy as estrogen climbs, but experiences vary a lot.',
  },
  ovulation: {
    name: 'Ovulation (estimated)',
    blurb: 'A surge of luteinizing hormone (LH) triggers an ovary to release an egg, which survives roughly 12–24 hours. Some people notice clearer cervical mucus or mild one-sided pain; many notice nothing.',
  },
  luteal: {
    name: 'Luteal phase',
    blurb: 'Progesterone rises to prepare the uterine lining. If pregnancy does not occur, hormone levels fall and the next period begins. Some people notice mood or physical changes before a period; many do not.',
  },
} as const

export const PHASE_COLORS = {
  menstrual: 'var(--ph-menstrual)', follicular: 'var(--ph-follicular)', ovulation: 'var(--ph-ovulation)', luteal: 'var(--ph-luteal)',
} as const

/** Supportive, non-prescriptive messages. None assume a given symptom. */
export const WELLNESS_MESSAGES: Record<string, string[]> = {
  general: [
    'Take a little time for yourself today. Your body deserves care and attention.',
    'Remember to be gentle with yourself today.',
    'A little self-care goes a long way.',
    'However today feels, you are allowed to move through it at your own pace.',
    'Rest, water, something nourishing: small kindnesses add up.',
  ],
  menstrual: [
    'If your body is asking for rest today, it is okay to listen.',
    'Some people like warmth and quiet during a period; do whatever feels good to you.',
  ],
  follicular: [
    'If you feel up for something you enjoy today, make space for it. If not, that is fine too.',
  ],
  ovulation: ['Check in with yourself today: what would feel good right now?'],
  luteal: [
    'Be extra patient with yourself if your energy shifts. Everyone\u2019s rhythm is different.',
  ],
}

export const MEDICAL_DISCLAIMER =
  'Luna provides educational information and cycle estimates for personal wellness tracking. It is not a medical diagnostic tool and should not be used as a substitute for professional medical advice or reliable contraception.'

export const MIN_AGE = 18
