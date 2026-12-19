// Verifies every education source URL still resolves. Run: npm run check:links
import { readFileSync } from 'node:fs'
const src = readFileSync('src/content/education.ts', 'utf8')
const urls = new Set([...src.matchAll(/https:\/\/[^'"`\s]+/g)].map((m) => m[0]).filter((u) => !u.includes('${')))
for (const m of src.matchAll(/NHS\('([^']+)'/g)) urls.add(`https://www.nhs.uk/${m[1]}`)
let bad = 0
for (const u of urls) {
  try {
    const r = await fetch(u, { method: 'GET', redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 luna-link-check' } })
    console.log(r.ok ? 'OK  ' : 'FAIL', r.status, u); if (!r.ok) bad++
  } catch (e) { console.log('FAIL', u, e.message); bad++ }
}
process.exit(bad ? 1 : 0)
