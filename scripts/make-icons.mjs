// Generates every icon from build/icon.svg. Run: npm run icons
import sharp from 'sharp'
import pngToIco from 'png-to-ico'
import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs'

const svg = readFileSync('build/icon.svg')
const png = (size, out, input = svg) => sharp(input, { density: 384 }).resize(size, size).png().toFile(out)

mkdirSync('public', { recursive: true })
await png(1024, 'build/icon.png')
await png(512, 'public/icon-512.png')
await png(192, 'public/icon-192.png')
await png(180, 'public/apple-touch-icon.png')
writeFileSync('public/moon.svg', svg)

// Windows .ico (multi-resolution) for installer, shortcut and exe
const sizes = [16, 24, 32, 48, 64, 128, 256]
const files = []
for (const s of sizes) { const f = `build/.ico-${s}.png`; await png(s, f); files.push(f) }
writeFileSync('build/icon.ico', await pngToIco(files))

// Android: adaptive foreground (crescent only, inside the 66% safe zone) + legacy launcher icons
const crescentOnly = Buffer.from(svg.toString()
  .replace(/<rect width="1024" height="1024" rx="232" fill="url\(#bg\)"\/>/, '')
  .replace(/<rect width="1024" height="1024" rx="232" fill="url\(#glow\)"\/>/, ''))
const fg = (size) => sharp(crescentOnly, { density: 384 }).resize(Math.round(size * 0.62), Math.round(size * 0.62))
  .extend({ top: Math.floor(size * 0.19), bottom: Math.ceil(size * 0.19), left: Math.floor(size * 0.19), right: Math.ceil(size * 0.19), background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .resize(size, size).png()
const res = 'android/app/src/main/res'
if (existsSync(res)) {
  const dens = { mdpi: [48, 108], hdpi: [72, 162], xhdpi: [96, 216], xxhdpi: [144, 324], xxxhdpi: [192, 432] }
  for (const [d, [legacy, adaptive]] of Object.entries(dens)) {
    const dir = `${res}/mipmap-${d}`
    await png(legacy, `${dir}/ic_launcher.png`)
    const round = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${legacy}" height="${legacy}"><circle cx="${legacy / 2}" cy="${legacy / 2}" r="${legacy / 2}"/></svg>`)
    await sharp(`${dir}/ic_launcher.png`).composite([{ input: round, blend: 'dest-in' }]).png().toFile(`${dir}/ic_launcher_round.png`)
    await fg(adaptive).toFile(`${dir}/ic_launcher_foreground.png`)
  }
  mkdirSync(`${res}/values`, { recursive: true })
  writeFileSync(`${res}/values/ic_launcher_background.xml`, '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#E9AEBA</color>\n</resources>\n')
}
// Android splash screens: ivory background with the Luna icon centred (same pixel sizes as the template's)
if (existsSync(res)) {
  const { readdirSync } = await import('node:fs')
  for (const d of readdirSync(res).filter((x) => x.startsWith('drawable') && existsSync(`${res}/${x}/splash.png`))) {
    const f = `${res}/${d}/splash.png`
    const { width, height } = await sharp(f).metadata()
    const icon = await sharp(svg, { density: 384 }).resize(Math.round(Math.min(width, height) * 0.28)).png().toBuffer()
    await sharp({ create: { width, height, channels: 4, background: '#FFFAF7' } }).composite([{ input: icon, gravity: 'center' }]).png().toFile(f + '.tmp')
    renameSync(f + '.tmp', f)
  }
}
console.log('icons generated')
