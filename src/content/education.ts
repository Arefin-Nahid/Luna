export interface Source { label: string; url: string }
export interface Article {
  id: string
  category: 'Cycle basics' | 'Fertility' | 'Reproductive Health & Protection' | 'Care'
  title: string
  summary: string
  body: string[]
  sources: Source[]
}

const NHS = (path: string, label: string): Source => ({ label: `NHS: ${label}`, url: `https://www.nhs.uk/${path}` })

/**
 * Educational content, kept general and cautious. Every article lists its sources.
 * Review dates matter: guidance changes, so re-verify before each release.
 */
export const CONTENT_REVIEWED = 'December 2026'

export const ARTICLES: Article[] = [
  {
    id: 'cycle', category: 'Cycle basics', title: 'Understanding the menstrual cycle',
    summary: 'What a cycle is, what is typical, and why yours may not match anyone else\u2019s.',
    body: [
      'A menstrual cycle is counted from the first day of one period to the day before the next. In adults it commonly lasts between about 21 and 35 days, and 28 days is only an average, not a target.',
      'A period usually lasts around 2 to 7 days. Cycles vary from person to person and also from month to month, especially after puberty, after pregnancy, and approaching menopause.',
      'Luna learns from the cycles you record instead of assuming 28 days, but any prediction is an estimate. The more cycles you log, the better the estimates tend to be.',
    ],
    sources: [NHS('conditions/periods/', 'Periods'), { label: 'WHO: Menstrual health', url: 'https://www.who.int/health-topics/menstrual-health' }],
  },
  {
    id: 'hormones', category: 'Cycle basics', title: 'Hormonal changes across the cycle',
    summary: 'The four phases and the hormones that drive them.',
    body: [
      'Estrogen and progesterone rise and fall through the cycle. Early on, both are low. In the follicular phase estrogen climbs as follicles mature; a surge of luteinizing hormone (LH) then triggers ovulation; in the luteal phase progesterone dominates until the cycle resets.',
      'These hormone shifts can influence how some people feel, but responses differ widely. Not everyone notices changes, and Luna never assumes you will.',
    ],
    sources: [NHS('conditions/periods/', 'Periods'), { label: 'ACOG: Women\u2019s health', url: 'https://www.acog.org/womens-health' }],
  },
  {
    id: 'ovulation', category: 'Fertility', title: 'Understanding ovulation',
    summary: 'When ovulation tends to happen, and why a calendar can only estimate it.',
    body: [
      'Ovulation is the release of an egg from an ovary. It commonly happens about 12\u201314 days before the next period starts, which means it is not always on day 14. In a longer cycle it usually happens later; in a shorter one, earlier.',
      'The egg survives roughly 12\u201324 hours after release. Ovulation can shift from cycle to cycle because of stress, illness, travel, and other factors.',
      'Calendar-based predictions cannot confirm that ovulation actually occurred. Luna labels every ovulation date as an estimate.',
    ],
    sources: [NHS('conditions/periods/fertility-in-the-menstrual-cycle/', 'Fertility and the menstrual cycle'), { label: 'ACOG: Women\u2019s health', url: 'https://www.acog.org/womens-health' }],
  },
  {
    id: 'fertile-window', category: 'Fertility', title: 'The fertile window, sperm survival and egg viability',
    summary: 'Why pregnancy risk is not limited to a single day.',
    body: [
      'Sperm can survive for up to about five days in the reproductive tract, while the egg survives about a day. So the days leading up to ovulation, and the day of ovulation, are when pregnancy is most likely. Luna shows this as an estimated window of roughly six days.',
      'Because ovulation timing varies and cannot be pinpointed from a calendar, pregnancy can happen outside the estimated window. There are no guaranteed \u201csafe\u201d days, which is why Luna does not mark any.',
    ],
    sources: [NHS('conditions/periods/fertility-in-the-menstrual-cycle/', 'Fertility and the menstrual cycle'), { label: 'CDC: Contraception', url: 'https://www.cdc.gov/contraception/about/index.html' }],
  },
  {
    id: 'confirm-ovulation', category: 'Fertility', title: 'Ways to confirm ovulation',
    summary: 'Tools that measure real signals instead of counting days.',
    body: [
      'Ovulation predictor kits (OPKs) detect the LH surge in urine, which typically comes about a day or two before ovulation.',
      'Basal body temperature (BBT), taken every morning before getting up, usually rises slightly after ovulation. It confirms ovulation only in hindsight, so it is not useful for predicting it.',
      'Changes in cervical mucus can also be a sign. None of these methods is a substitute for contraception, and results can be hard to interpret; a clinician can help.',
    ],
    sources: [NHS('conditions/infertility/', 'Infertility'), { label: 'ACOG: Women\u2019s health', url: 'https://www.acog.org/womens-health' }],
  },
  {
    id: 'irregular', category: 'Care', title: 'Cycle irregularities and when to seek advice',
    summary: 'Patterns worth mentioning to a doctor or nurse.',
    body: [
      'Some variation is normal. It can be worth speaking to a healthcare professional if: periods stop for three months or more and you are not pregnant; cycles are regularly shorter than about 21 days or longer than about 35 days; bleeding lasts more than 7 days; you soak through a pad or tampon every hour for several hours; bleeding happens between periods or after sex; or pain is severe or disrupts daily life.',
      'Luna can point out patterns in what you have logged, but it cannot diagnose anything. If you could be pregnant, a pregnancy test is a sensible first step. If you feel very unwell or bleeding is extremely heavy, seek urgent medical care.',
    ],
    sources: [NHS('conditions/periods/heavy-periods/', 'Heavy periods'), NHS('conditions/irregular-periods/', 'Irregular periods')],
  },
  {
    id: 'how-pregnancy', category: 'Reproductive Health & Protection', title: 'How pregnancy can occur',
    summary: 'The basics, stated plainly and without judgement.',
    body: [
      'Pregnancy can happen when sperm meet an egg, which can occur after vaginal sex without effective contraception. This can happen on any day that sperm are present around the time of ovulation.',
      'Because sperm can survive for days and ovulation timing is hard to predict, risk is not necessarily zero outside the predicted fertile window.',
    ],
    sources: [NHS('conditions/contraception/', 'Contraception'), { label: 'CDC: Contraception', url: 'https://www.cdc.gov/contraception/about/index.html' }],
  },
  {
    id: 'tracking-not-contraception', category: 'Reproductive Health & Protection', title: 'Why cycle tracking alone is not reliable contraception',
    summary: 'Calendar estimates have real error, and Luna is not a contraceptive.',
    body: [
      'Fertility-awareness methods that rely on calendar estimates have much higher failure rates with typical use than most other methods. Cycles vary, predictions are uncertain, and a single early ovulation can change everything.',
      'Luna\u2019s estimates are for understanding your body, not for avoiding pregnancy. Do not rely on this app to prevent pregnancy.',
    ],
    sources: [{ label: 'CDC: Contraception effectiveness', url: 'https://www.cdc.gov/contraception/about/index.html' }, NHS('conditions/contraception/', 'Contraception')],
  },
  {
    id: 'methods', category: 'Reproductive Health & Protection', title: 'Evidence-based contraceptive methods',
    summary: 'An overview. A clinician can help choose what fits you.',
    body: [
      'Methods fall into broad groups: long-acting reversible methods (hormonal implants and intrauterine devices, IUDs), which are among the most effective with typical use; hormonal methods such as the pill, patch, ring and injection; barrier methods such as condoms; and permanent methods such as sterilisation.',
      'Effectiveness depends heavily on correct, consistent use. For example, public-health data show that methods you must remember each time or each day have noticeably higher failure rates in real-world use than implants or IUDs.',
      'Luna does not recommend or prescribe any method. A doctor, nurse, or sexual health clinic can discuss options, side effects, and what suits your health and circumstances.',
    ],
    sources: [NHS('conditions/contraception/', 'Contraception'), { label: 'WHO: Family planning/contraception', url: 'https://www.who.int/news-room/fact-sheets/detail/family-planning-contraception-methods' }, { label: 'CDC: Contraception', url: 'https://www.cdc.gov/contraception/about/index.html' }],
  },
  {
    id: 'condoms-sti', category: 'Reproductive Health & Protection', title: 'Condoms and STI awareness',
    summary: 'The only common methods that reduce both pregnancy and many STIs.',
    body: [
      'Condoms, when used correctly every time, reduce the risk of pregnancy and of many sexually transmitted infections (STIs). Most other contraceptives, including the pill and IUDs, do not protect against STIs.',
      'Many STIs have no symptoms, so regular testing is the only way to know. Many are easily treatable, and early treatment protects your health and your partner\u2019s. Vaccines exist against HPV and hepatitis B.',
      'If you have symptoms or think you may have been exposed, a sexual health clinic or doctor can test and advise confidentially.',
    ],
    sources: [NHS('conditions/sexually-transmitted-infections-stis/', 'STIs'), { label: 'CDC: STI prevention', url: 'https://www.cdc.gov/std/' }, { label: 'WHO: STIs fact sheet', url: 'https://www.who.int/news-room/fact-sheets/detail/sexually-transmitted-infections-(stis)' }],
  },
  {
    id: 'emergency', category: 'Reproductive Health & Protection', title: 'Emergency contraception',
    summary: 'What it is and why speed matters.',
    body: [
      'Emergency contraception can reduce the chance of pregnancy after unprotected sex or a contraceptive failure (for example a split condom or missed pills). Options include certain pills and a copper IUD fitted by a clinician.',
      'The sooner it is used the better, and different options have different time limits. Please speak to a pharmacist, doctor, or sexual health clinic promptly; they can tell you what applies to you. Emergency contraception does not protect against STIs, and it is not meant to be a regular method.',
    ],
    sources: [NHS('conditions/contraception/emergency-contraception/', 'Emergency contraception'), { label: 'WHO: Emergency contraception', url: 'https://www.who.int/news-room/fact-sheets/detail/emergency-contraception' }],
  },
]
