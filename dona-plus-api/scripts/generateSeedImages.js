// Gera as ilustrações de demonstração (SVG) em public/uploads/seed.
// Uso: node scripts/generateSeedImages.js   (já vem gerado no projeto)
const fs = require('fs')
const path = require('path')
const { PRODUCTS, BANNERS } = require('./seedData')

const OUT = path.join(__dirname, '..', 'public', 'uploads', 'seed')
fs.mkdirSync(OUT, { recursive: true })

const hsl = (h, s, l) => `hsl(${h} ${s}% ${l}%)`

// Desenhos (canvas 600x800, centralizados em x=300). `c` = cor da peça, `d` = tom mais escuro.
const SHAPES = {
  dress: (c, d) => `
    <path d="M240 170 L268 170 Q300 215 332 170 L360 170 L382 340 L218 340 Z" fill="${c}"/>
    <path d="M218 340 L382 340 L480 700 Q300 735 120 700 Z" fill="${c}"/>
    <path d="M218 340 L382 340" stroke="${d}" stroke-width="10"/>
    <path d="M300 345 L300 715" stroke="${d}" stroke-width="2" opacity=".25"/>`,
  'dress-long': (c, d) => `
    <path d="M245 160 L270 160 Q300 205 330 160 L355 160 L372 330 L228 330 Z" fill="${c}"/>
    <path d="M228 330 L372 330 L440 740 Q300 765 160 740 Z" fill="${c}"/>
    <path d="M228 330 L372 330" stroke="${d}" stroke-width="12"/>
    <path d="M262 340 Q250 560 215 745 M338 340 Q350 560 385 745" stroke="${d}" stroke-width="3" fill="none" opacity=".3"/>`,
  'dress-wrap': (c, d) => `
    <path d="M235 165 L265 165 L300 300 L335 165 L365 165 L390 345 L210 345 Z" fill="${c}"/>
    <path d="M210 345 L390 345 L490 705 Q300 740 110 705 Z" fill="${c}"/>
    <path d="M265 165 L300 300 L335 165" stroke="${d}" stroke-width="6" fill="none"/>
    <path d="M210 345 L390 345" stroke="${d}" stroke-width="12"/>
    <path d="M335 345 L360 450" stroke="${d}" stroke-width="3" opacity=".4"/>`,
  'dress-tube': (c, d) => `
    <path d="M232 175 L262 175 Q300 215 338 175 L368 175 L392 360 L378 620 L222 620 L208 360 Z" fill="${c}"/>
    <path d="M208 360 L392 360" stroke="${d}" stroke-width="8" opacity=".5"/>
    <path d="M222 620 L378 620" stroke="${d}" stroke-width="6" opacity=".4"/>`,
  blouse: (c, d) => `
    <path d="M232 175 Q300 225 368 175 L470 245 L428 335 L392 305 L392 610 L208 610 L208 305 L172 335 L130 245 Z" fill="${c}"/>
    <path d="M232 175 Q300 225 368 175" stroke="${d}" stroke-width="8" fill="none"/>
    <path d="M208 610 L392 610" stroke="${d}" stroke-width="10" opacity=".5"/>`,
  'blouse-puff': (c, d) => `
    <path d="M236 175 Q300 215 364 175 Q440 200 470 270 Q500 330 440 350 L392 320 L392 600 L208 600 L208 320 L160 350 Q100 330 130 270 Q160 200 236 175 Z" fill="${c}"/>
    <path d="M236 175 Q300 215 364 175" stroke="${d}" stroke-width="8" fill="none"/>
    <circle cx="450" cy="345" r="10" fill="${d}" opacity=".5"/><circle cx="150" cy="345" r="10" fill="${d}" opacity=".5"/>`,
  shirt: (c, d) => `
    <path d="M225 170 L300 215 L375 170 L475 250 L435 340 L395 310 L395 640 L205 640 L205 310 L165 340 L125 250 Z" fill="${c}"/>
    <path d="M225 170 L300 215 L375 170 L340 160 L300 195 L260 160 Z" fill="${d}" opacity=".7"/>
    <path d="M300 215 L300 640" stroke="${d}" stroke-width="4"/>
    <circle cx="300" cy="300" r="5" fill="${d}"/><circle cx="300" cy="400" r="5" fill="${d}"/><circle cx="300" cy="500" r="5" fill="${d}"/><circle cx="300" cy="590" r="5" fill="${d}"/>`,
  tank: (c, d) => `
    <path d="M248 160 L272 160 Q300 235 328 160 L352 160 L384 330 L384 600 L216 600 L216 330 Z" fill="${c}"/>
    <path d="M216 600 L384 600" stroke="${d}" stroke-width="10" opacity=".5"/>`,
  pants: (c, d) => `
    <path d="M215 200 L385 200 L400 720 L318 720 L300 390 L282 720 L200 720 Z" fill="${c}"/>
    <path d="M215 200 L385 200" stroke="${d}" stroke-width="14"/>
    <path d="M300 215 L300 390" stroke="${d}" stroke-width="3" opacity=".6"/>
    <rect x="255" y="235" width="26" height="9" rx="4" fill="${d}" opacity=".5"/>`,
  'pants-wide': (c, d) => `
    <path d="M215 200 L385 200 L470 735 L322 735 L300 400 L278 735 L130 735 Z" fill="${c}"/>
    <path d="M215 200 L385 200" stroke="${d}" stroke-width="14"/>
    <path d="M300 215 L300 400" stroke="${d}" stroke-width="3" opacity=".6"/>
    <path d="M130 735 L278 735 M322 735 L470 735" stroke="${d}" stroke-width="6" opacity=".5"/>`,
  bag: (c, d) => `
    <path d="M215 360 Q215 190 300 190 Q385 190 385 360" stroke="${d}" stroke-width="14" fill="none" stroke-linecap="round"/>
    <rect x="160" y="350" width="280" height="260" rx="28" fill="${c}"/>
    <path d="M160 440 L440 440" stroke="${d}" stroke-width="5" opacity=".5"/>
    <rect x="282" y="420" width="36" height="40" rx="8" fill="#e9b949"/>`,
  necklace: (c, d) => `
    <path d="M165 180 Q300 610 435 180" stroke="#d9a62e" stroke-width="9" fill="none" stroke-linecap="round"/>
    <circle cx="300" cy="445" r="34" fill="${c}" stroke="#d9a62e" stroke-width="7"/>
    <circle cx="300" cy="445" r="12" fill="${d}" opacity=".6"/>`,
  scarf: (c, d) => `
    <path d="M130 250 Q300 160 470 250 L440 330 Q300 260 160 330 Z" fill="${c}"/>
    <path d="M250 300 Q270 520 220 700 L300 690 Q340 520 330 310 Z" fill="${c}"/>
    <path d="M330 310 Q350 500 400 650 L460 620 Q400 480 380 300 Z" fill="${d}" opacity=".85"/>
    <circle cx="200" cy="285" r="9" fill="${d}" opacity=".6"/><circle cx="300" cy="270" r="9" fill="${d}" opacity=".6"/><circle cx="400" cy="285" r="9" fill="${d}" opacity=".6"/>`,
  belt: (c, d) => `
    <path d="M70 360 Q300 330 530 360 L530 430 Q300 400 70 430 Z" fill="${c}"/>
    <path d="M110 395 L490 395" stroke="${d}" stroke-width="3" stroke-dasharray="14 10" opacity=".6"/>
    <rect x="262" y="350" width="76" height="90" rx="14" fill="none" stroke="#d9a62e" stroke-width="12"/>`
}

function productSvg(p) {
  const bg1 = hsl(p.hue, 45, 92)
  const bg2 = hsl(p.hue, 38, 78)
  const color = hsl(p.hue, 52, 40)
  const dark = hsl(p.hue, 55, 26)
  const isClothing = !['bag', 'necklace', 'scarf', 'belt'].includes(p.type)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" role="img" aria-label="${p.name}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>
  <rect width="600" height="800" fill="url(#g)"/>
  <circle cx="470" cy="150" r="120" fill="#fff" opacity=".25"/>
  <ellipse cx="300" cy="765" rx="170" ry="16" fill="#000" opacity=".12"/>
  ${isClothing ? `<path d="M300 150 Q300 115 330 115 Q352 115 352 135" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>` : ''}
  ${SHAPES[p.type](color, dark)}
</svg>
`
}

function bannerSvg(b) {
  const bg1 = hsl(b.hue, 50, 90)
  const bg2 = hsl(b.hue, 42, 72)
  const c1 = hsl(b.hue, 52, 40)
  const c2 = hsl((b.hue + 40) % 360, 50, 52)
  const dark = hsl(b.hue, 55, 24)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760" role="img" aria-label="${b.title} ${b.highlight}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient></defs>
  <rect width="1200" height="760" fill="url(#g)"/>
  <circle cx="900" cy="200" r="260" fill="#fff" opacity=".25"/>
  <circle cx="1080" cy="640" r="180" fill="#fff" opacity=".18"/>
  <g transform="translate(430 20) scale(1.0)">${SHAPES['dress-long'](c1, dark)}</g>
  <g transform="translate(250 90) scale(.85)">${SHAPES['blouse-puff'](c2, dark)}</g>
  <g transform="translate(560 120) scale(.8)">${SHAPES['pants-wide'](dark, c1)}</g>
</svg>
`
}

for (const p of PRODUCTS) fs.writeFileSync(path.join(OUT, `${p.slug}.svg`), productSvg(p))
for (const b of BANNERS) fs.writeFileSync(path.join(OUT, `${b.slug}.svg`), bannerSvg(b))

console.log(`Geradas ${PRODUCTS.length} imagens de produto e ${BANNERS.length} de banner em ${OUT}`)
