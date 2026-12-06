'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Check, Copy, Download } from 'lucide-react'
import { Mascot, type MascotMood } from '../illustrations/Mascot'
import { SpotifyGlyph, NetflixGlyph, YoutubeGlyph, DisneyGlyph } from '../illustrations/BrandGlyphs'
import { displayFont, downloadCanvas, rasterize } from './exportPng'

/** Instagram's tallest feed format, so a post takes the most screen it can. */
const W = 1080
const H = 1350
const M = 88

const INK = '#050b1a'
const MUTED = '#5b6478'
const BRAND = '#00d99a'
const LINE = '#e3e8f2'

/**
 * Prices verified against providers in September 2026. Seat counts are the ones
 * the provider actually sells — not what the catalogue used to claim — because a
 * public post is a price claim we have to stand behind.
 */
const PLANS = [
  { key: 'spotify' as const, name: 'Spotify Family', color: '#1db954', full: 299, seats: 6 },
  { key: 'youtube' as const, name: 'YouTube Premium', color: '#ff0033', full: 459, seats: 6 },
  { key: 'netflix' as const, name: 'Netflix Premium', color: '#e50914', full: 419, seats: 4 },
  { key: 'disney' as const, name: 'Disney+ Standard', color: '#0063e5', full: 219, seats: 2 },
]

type PlanKey = (typeof PLANS)[number]['key']

const GLYPHS: Record<PlanKey, (p: { className?: string }) => React.ReactElement> = {
  spotify: SpotifyGlyph,
  youtube: YoutubeGlyph,
  netflix: NetflixGlyph,
  disney: DisneyGlyph,
}

const MOODS: MascotMood[] = ['wave', 'cheer', 'think', 'search']

interface Assets {
  mascots: Partial<Record<MascotMood, HTMLImageElement>>
  glyphs: Partial<Record<PlanKey, HTMLImageElement>>
  family: string
}

const share = (plan: (typeof PLANS)[number]) => Math.round(plan.full / plan.seats)
const cut = (plan: (typeof PLANS)[number]) => Math.round((1 - share(plan) / plan.full) * 100)
const czk = (n: number) => n.toLocaleString('cs-CZ')

function rgba(hex: string, alpha: number) {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  opts: { font: string; color: string; align?: CanvasTextAlign },
) {
  ctx.font = opts.font
  ctx.fillStyle = opts.color
  ctx.textAlign = opts.align ?? 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(value, x, y)
  ctx.textAlign = 'left'
}

/** White, but not flat — the same field the ad and the banner use. */
function field(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, W, H)

  const bloom = ctx.createRadialGradient(W / 2, H * 0.3, 40, W / 2, H * 0.3, 900)
  bloom.addColorStop(0, 'rgba(0,217,154,0.14)')
  bloom.addColorStop(1, 'rgba(0,217,154,0)')
  ctx.fillStyle = bloom
  ctx.fillRect(0, 0, W, H)

  ctx.strokeStyle = 'rgba(5,11,26,0.04)'
  ctx.lineWidth = 2
  ctx.beginPath()
  for (let x = 0; x <= W; x += 108) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, H)
  }
  for (let y = 0; y <= H; y += 108) {
    ctx.moveTo(0, y)
    ctx.lineTo(W, y)
  }
  ctx.stroke()
}

function darkField(ctx: CanvasRenderingContext2D) {
  const g = ctx.createLinearGradient(0, 0, W * 0.6, H)
  g.addColorStop(0, '#050b1a')
  g.addColorStop(0.55, '#0d1b36')
  g.addColorStop(1, '#0b3a34')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)

  const bloom = ctx.createRadialGradient(W / 2, H * 0.34, 40, W / 2, H * 0.34, 760)
  bloom.addColorStop(0, 'rgba(0,217,154,0.22)')
  bloom.addColorStop(1, 'rgba(0,217,154,0)')
  ctx.fillStyle = bloom
  ctx.fillRect(0, 0, W, H)
}

function kicker(ctx: CanvasRenderingContext2D, a: Assets, label: string, y: number) {
  ctx.fillStyle = BRAND
  roundRect(ctx, M, y - 22, 52, 5, 3)
  ctx.fill()
  ctx.letterSpacing = '0.18em'
  text(ctx, label.toUpperCase(), M + 74, y - 12, { font: `700 26px ${a.family}`, color: BRAND })
  ctx.letterSpacing = '0px'
}

/** Wordmark and address, identical on every post so the set reads as a series. */
function footer(ctx: CanvasRenderingContext2D, a: Assets, dark = false) {
  const y = H - 74
  ctx.letterSpacing = '-0.045em'
  ctx.font = `800 44px ${a.family}`
  const nameWidth = ctx.measureText('Ušetři').width
  ctx.fillStyle = dark ? '#ffffff' : INK
  ctx.textBaseline = 'alphabetic'
  ctx.fillText('Ušetři', M, y)
  ctx.fillStyle = BRAND
  ctx.fillText('.', M + nameWidth, y)
  ctx.letterSpacing = '0px'

  text(ctx, 'usetri.app', W - M, y, {
    font: `600 32px ${a.family}`,
    color: dark ? 'rgba(255,255,255,0.55)' : MUTED,
    align: 'right',
  })
}

function planTile(ctx: CanvasRenderingContext2D, a: Assets, key: PlanKey, x: number, y: number, size: number) {
  const plan = PLANS.find((p) => p.key === key)
  if (!plan) return
  ctx.fillStyle = rgba(plan.color, 0.13)
  roundRect(ctx, x, y, size, size, size * 0.3)
  ctx.fill()
  const glyph = a.glyphs[key]
  if (glyph) ctx.drawImage(glyph, x + size * 0.22, y + size * 0.22, size * 0.56, size * 0.56)
}

/* ---------------- the posts ---------------- */

function postPriceShock(ctx: CanvasRenderingContext2D, a: Assets) {
  const plan = PLANS[0]
  field(ctx)
  kicker(ctx, a, plan.name, 200)

  text(ctx, `${czk(plan.full)} Kč`, M, 380, { font: `800 96px ${a.family}`, color: MUTED })
  ctx.strokeStyle = '#d63b2f'
  ctx.lineWidth = 9
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(M - 8, 348)
  ctx.lineTo(M + ctx.measureText(`${czk(plan.full)} Kč`).width + 8, 344)
  ctx.stroke()

  ctx.letterSpacing = '-0.04em'
  text(ctx, `${czk(share(plan))} Kč`, M, 600, { font: `800 200px ${a.family}`, color: INK })
  ctx.letterSpacing = '0px'

  text(ctx, `když se o tarif podělí ${plan.seats} lidí`, M, 676, {
    font: `500 40px ${a.family}`,
    color: MUTED,
  })

  ctx.fillStyle = BRAND
  roundRect(ctx, M, 740, 300, 92, 46)
  ctx.fill()
  text(ctx, `−${cut(plan)} % měsíčně`, M + 150, 800, {
    font: `700 38px ${a.family}`,
    color: '#00251a',
    align: 'center',
  })

  planTile(ctx, a, plan.key, W - M - 150, 190, 150)
  const mascot = a.mascots.cheer
  if (mascot) ctx.drawImage(mascot, W - M - 330, 880, 340, 340)

  footer(ctx, a)
}

function postPriceTable(ctx: CanvasRenderingContext2D, a: Assets) {
  field(ctx)
  kicker(ctx, a, 'Ceník', 200)

  ctx.letterSpacing = '-0.04em'
  text(ctx, 'Kolik platíš', M, 306, { font: `800 84px ${a.family}`, color: INK })
  text(ctx, 'a kolik bys mohl', M, 394, { font: `800 84px ${a.family}`, color: BRAND })
  ctx.letterSpacing = '0px'

  let y = 480
  for (const plan of PLANS) {
    planTile(ctx, a, plan.key, M, y + 14, 88)
    text(ctx, plan.name, M + 118, y + 56, { font: `700 38px ${a.family}`, color: INK })
    text(ctx, `${plan.seats} míst`, M + 118, y + 100, { font: `500 28px ${a.family}`, color: MUTED })

    text(ctx, `${czk(plan.full)} Kč`, W - M - 200, y + 56, {
      font: `500 34px ${a.family}`,
      color: MUTED,
      align: 'right',
    })
    ctx.strokeStyle = MUTED
    ctx.lineWidth = 3
    const wide = ctx.measureText(`${czk(plan.full)} Kč`).width
    ctx.beginPath()
    ctx.moveTo(W - M - 200 - wide, y + 44)
    ctx.lineTo(W - M - 200, y + 44)
    ctx.stroke()

    text(ctx, `${czk(share(plan))} Kč`, W - M, y + 62, {
      font: `800 48px ${a.family}`,
      color: INK,
      align: 'right',
    })

    y += 148
    if (plan !== PLANS[PLANS.length - 1]) {
      ctx.strokeStyle = LINE
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(M, y - 26)
      ctx.lineTo(W - M, y - 26)
      ctx.stroke()
    }
  }

  footer(ctx, a)
}

function postSteps(ctx: CanvasRenderingContext2D, a: Assets) {
  field(ctx)
  kicker(ctx, a, 'Jak to funguje', 200)

  ctx.letterSpacing = '-0.04em'
  text(ctx, 'Tři kroky', M, 322, { font: `800 96px ${a.family}`, color: INK })
  ctx.letterSpacing = '0px'

  const steps = [
    ['Najdi skupinu', 'Vyber službu a připoj se k volnému místu.'],
    ['Zaplať svůj podíl', 'Jednou měsíčně, QR platbou z banky.'],
    ['Používej', 'Vlastní účet, vlastní heslo, vlastní profil.'],
  ]

  let y = 470
  steps.forEach(([title, body], i) => {
    ctx.fillStyle = i === 0 ? BRAND : rgba('#050b1a', 0.06)
    roundRect(ctx, M, y, 84, 84, 26)
    ctx.fill()
    text(ctx, String(i + 1), M + 42, y + 58, {
      font: `800 44px ${a.family}`,
      color: i === 0 ? '#00251a' : INK,
      align: 'center',
    })

    text(ctx, title, M + 122, y + 42, { font: `700 46px ${a.family}`, color: INK })
    text(ctx, body, M + 122, y + 92, { font: `500 32px ${a.family}`, color: MUTED })
    y += 168
  })

  const mascot = a.mascots.wave
  if (mascot) ctx.drawImage(mascot, W - M - 300, 960, 300, 300)

  footer(ctx, a)
}

function postSafety(ctx: CanvasRenderingContext2D, a: Assets) {
  field(ctx)
  kicker(ctx, a, 'Přímá platba', 200)

  ctx.letterSpacing = '-0.04em'
  text(ctx, 'Platíš přímo', M, 330, { font: `800 84px ${a.family}`, color: INK })
  text(ctx, 'organizátorovi', M, 424, { font: `800 84px ${a.family}`, color: BRAND })
  ctx.letterSpacing = '0px'

  const lines = [
    'QR platba přímo z tvé banky.',
    'Ušetři peníze nepřijímá ani nedrží.',
    'Bez poplatku za zprostředkování.',
  ]

  let y = 550
  for (const line of lines) {
    ctx.fillStyle = BRAND
    roundRect(ctx, M, y - 26, 34, 34, 10)
    ctx.fill()
    ctx.strokeStyle = '#00251a'
    ctx.lineWidth = 5
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.beginPath()
    ctx.moveTo(M + 9, y - 10)
    ctx.lineTo(M + 15, y - 3)
    ctx.lineTo(M + 25, y - 17)
    ctx.stroke()

    text(ctx, line, M + 62, y, { font: `500 36px ${a.family}`, color: INK })
    y += 92
  }

  const mascot = a.mascots.think
  if (mascot) ctx.drawImage(mascot, W - M - 340, 880, 340, 340)

  footer(ctx, a)
}

function postCta(ctx: CanvasRenderingContext2D, a: Assets) {
  darkField(ctx)

  const mascot = a.mascots.cheer
  if (mascot) ctx.drawImage(mascot, W / 2 - 210, 310, 420, 420)

  ctx.letterSpacing = '-0.045em'
  ctx.font = `800 140px ${a.family}`
  ctx.textBaseline = 'alphabetic'
  const nameWidth = ctx.measureText('Ušetři').width
  const dotWidth = ctx.measureText('.').width
  const left = W / 2 - (nameWidth + dotWidth) / 2
  ctx.fillStyle = '#ffffff'
  ctx.fillText('Ušetři', left, 860)
  ctx.fillStyle = BRAND
  ctx.fillText('.', left + nameWidth, 860)
  ctx.letterSpacing = '0px'

  text(ctx, 'plať jen svůj podíl', W / 2, 930, {
    font: `500 42px ${a.family}`,
    color: 'rgba(255,255,255,0.6)',
    align: 'center',
  })

  ctx.font = `700 44px ${a.family}`
  const url = 'usetri.app'
  const urlWidth = ctx.measureText(url).width
  ctx.fillStyle = BRAND
  roundRect(ctx, W / 2 - urlWidth / 2 - 48, 1010, urlWidth + 96, 100, 50)
  ctx.fill()
  text(ctx, url, W / 2, 1074, { font: `700 44px ${a.family}`, color: '#00251a', align: 'center' })
}


/** Big centred statement, the format people screenshot and send to friends. */
function postTag(ctx: CanvasRenderingContext2D, a: Assets) {
  darkField(ctx)

  ctx.letterSpacing = '-0.045em'
  const lines = ['Označ kámoše,', 'co ti pořád', 'dluží za', 'Netflix']
  lines.forEach((line, i) => {
    text(ctx, line, W / 2, 330 + i * 128, {
      font: `800 118px ${a.family}`,
      color: i === 3 ? BRAND : '#ffffff',
      align: 'center',
    })
  })
  ctx.letterSpacing = '0px'

  text(ctx, 'ať ví, že už se to dá řešit jinak', W / 2, 900, {
    font: `500 38px ${a.family}`,
    color: 'rgba(255,255,255,0.55)',
    align: 'center',
  })

  const mascot = a.mascots.think
  if (mascot) ctx.drawImage(mascot, W / 2 - 150, 950, 300, 300)
  footer(ctx, a, true)
}

/** POV meme: six seats in the plan, one person using them. */
function postPov(ctx: CanvasRenderingContext2D, a: Assets) {
  const plan = PLANS[0]
  field(ctx)

  text(ctx, 'POV:', M, 250, { font: `800 64px ${a.family}`, color: BRAND })
  ctx.letterSpacing = '-0.04em'
  ;['platíš Spotify Family', 'za 299 Kč a používáš', 'ho úplně sám'].forEach((line, i) =>
    text(ctx, line, M, 360 + i * 92, { font: `800 80px ${a.family}`, color: INK }),
  )
  ctx.letterSpacing = '0px'

  // the plan's six seats: one taken, five paid for and empty
  const size = 128
  const gap = (W - 2 * M - 3 * size) / 2
  for (let i = 0; i < plan.seats; i++) {
    const x = M + (i % 3) * (size + gap)
    const y = 660 + Math.floor(i / 3) * (size + 40)
    ctx.fillStyle = i === 0 ? INK : '#ffffff'
    roundRect(ctx, x, y, size, size, 40)
    ctx.fill()
    if (i > 0) {
      ctx.setLineDash([14, 12])
      ctx.strokeStyle = 'rgba(5,11,26,0.25)'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.setLineDash([])
      text(ctx, '?', x + size / 2, y + size / 2 + 22, { font: `700 60px ${a.family}`, color: 'rgba(5,11,26,0.3)', align: 'center' })
    } else {
      text(ctx, 'ty', x + size / 2, y + size / 2 + 18, { font: `800 48px ${a.family}`, color: '#ffffff', align: 'center' })
    }
  }

  text(ctx, '5 míst zaplacených a prázdných.', M, 1080, { font: `600 38px ${a.family}`, color: MUTED })
  footer(ctx, a)
}

/** Receipt of what a year of subscriptions really costs. */
function postReceipt(ctx: CanvasRenderingContext2D, a: Assets) {
  field(ctx)
  kicker(ctx, a, 'Tvoje účtenka za rok', 190)

  const x = M + 40
  const w = W - 2 * M - 80
  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = 'rgba(5,11,26,0.14)'
  ctx.shadowBlur = 50
  ctx.shadowOffsetY = 20
  roundRect(ctx, x, 250, w, 860, 28)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  const ix = x + 56
  const rx = x + w - 56
  text(ctx, 'PŘEDPLATNÉ · 12 MĚSÍCŮ', ix, 330, { font: `700 26px ${a.family}`, color: MUTED })

  let y = 420
  let total = 0
  let shared = 0
  for (const plan of PLANS) {
    total += plan.full * 12
    shared += share(plan) * 12
    text(ctx, plan.name, ix, y, { font: `600 36px ${a.family}`, color: INK })
    text(ctx, `${czk(plan.full * 12)} Kč`, rx, y, { font: `700 36px ${a.family}`, color: INK, align: 'right' })
    y += 74
  }

  ctx.setLineDash([10, 10])
  ctx.strokeStyle = 'rgba(5,11,26,0.25)'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(ix, y - 20)
  ctx.lineTo(rx, y - 20)
  ctx.stroke()
  ctx.setLineDash([])

  text(ctx, 'Celkem sám', ix, y + 50, { font: `700 40px ${a.family}`, color: INK })
  text(ctx, `${czk(total)} Kč`, rx, y + 50, { font: `800 44px ${a.family}`, color: '#d63b2f', align: 'right' })
  text(ctx, 'Ve skupinách', ix, y + 130, { font: `700 40px ${a.family}`, color: INK })
  text(ctx, `${czk(shared)} Kč`, rx, y + 130, { font: `800 44px ${a.family}`, color: BRAND, align: 'right' })

  ctx.fillStyle = BRAND
  roundRect(ctx, ix, y + 190, rx - ix, 96, 26)
  ctx.fill()
  text(ctx, `Zůstane ti ${czk(total - shared)} Kč`, (ix + rx) / 2, y + 252, {
    font: `800 42px ${a.family}`,
    color: '#00251a',
    align: 'center',
  })
  footer(ctx, a)
}

/** This-or-that split, made for comment bait. */
function postThisOrThat(ctx: CanvasRenderingContext2D, a: Assets) {
  const plan = PLANS[1]
  darkField(ctx)
  ctx.fillStyle = '#f3f5f9'
  ctx.fillRect(0, 0, W / 2, H)

  // the title sits across the seam, so it gets its own white pill
  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = 'rgba(5,11,26,0.18)'
  ctx.shadowBlur = 40
  roundRect(ctx, W / 2 - 280, 110, 560, 120, 60)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  text(ctx, 'Co vybereš?', W / 2, 192, { font: `800 64px ${a.family}`, color: INK, align: 'center' })

  planTile(ctx, a, plan.key, W / 4 - 60, 300, 120)
  planTile(ctx, a, plan.key, (3 * W) / 4 - 60, 300, 120)

  text(ctx, 'A', W / 4, 540, { font: `800 60px ${a.family}`, color: MUTED, align: 'center' })
  text(ctx, `${czk(plan.full)} Kč`, W / 4, 700, { font: `800 104px ${a.family}`, color: INK, align: 'center' })
  text(ctx, 'platíš sám', W / 4, 770, { font: `500 36px ${a.family}`, color: MUTED, align: 'center' })

  text(ctx, 'B', (3 * W) / 4, 540, { font: `800 60px ${a.family}`, color: BRAND, align: 'center' })
  text(ctx, `${czk(share(plan))} Kč`, (3 * W) / 4, 700, { font: `800 104px ${a.family}`, color: '#ffffff', align: 'center' })
  text(ctx, `ve skupině ${plan.seats} lidí`, (3 * W) / 4, 770, {
    font: `500 36px ${a.family}`,
    color: 'rgba(255,255,255,0.6)',
    align: 'center',
  })

  ctx.fillStyle = '#ffffff'
  roundRect(ctx, W / 2 - 360, 870, 720, 80, 40)
  ctx.fill()
  text(ctx, `stejný ${plan.name}, bez reklam`, W / 2, 922, { font: `600 32px ${a.family}`, color: INK, align: 'center' })
  ctx.fillStyle = BRAND
  roundRect(ctx, W / 2 - 300, 980, 600, 100, 50)
  ctx.fill()
  text(ctx, 'Napiš A nebo B ↓', W / 2, 1045, { font: `800 42px ${a.family}`, color: '#00251a', align: 'center' })
}

/** What the saved money turns into, the "imagine" post. */
function postSpend(ctx: CanvasRenderingContext2D, a: Assets) {
  const plan = PLANS[1]
  const saved = (plan.full - share(plan)) * 12
  field(ctx)
  kicker(ctx, a, 'Co s ušetřenými penězi?', 200)

  text(ctx, 'Za rok ti zůstane', M, 300, { font: `500 40px ${a.family}`, color: MUTED })
  ctx.letterSpacing = '-0.05em'
  text(ctx, `${czk(saved)} Kč`, M, 450, { font: `800 160px ${a.family}`, color: INK })
  ctx.letterSpacing = '0px'
  text(ctx, `jen na ${plan.name}. To je zhruba:`, M, 520, { font: `500 36px ${a.family}`, color: MUTED })

  const items = [
    ['30×', 'kebab po škole'],
    ['15×', 'kino s popcornem'],
    ['1×', 'víkend na horách'],
  ]
  items.forEach(([n, label], i) => {
    const y = 600 + i * 150
    ctx.fillStyle = i === 0 ? rgba('#00d99a', 0.14) : '#ffffff'
    roundRect(ctx, M, y, 620, 120, 30)
    ctx.fill()
    ctx.strokeStyle = i === 0 ? BRAND : LINE
    ctx.lineWidth = 3
    ctx.stroke()
    text(ctx, n, M + 40, y + 78, { font: `800 52px ${a.family}`, color: BRAND })
    text(ctx, label, M + 160, y + 76, { font: `700 40px ${a.family}`, color: INK })
  })

  const mascot = a.mascots.cheer
  if (mascot) ctx.drawImage(mascot, W - M - 300, 960, 300, 300)
  footer(ctx, a)
}

/** Hashtags live on their own line so they can be moved to the first comment. */
const TAGS = '#usetri #predplatne #uspory #osobnifinance #financetipy #ceskystartup'

/** Greedy word wrap for canvas text. */
function wrap(ctx: CanvasRenderingContext2D, value: string, font: string, max: number) {
  ctx.font = font
  const lines: string[] = []
  let line = ''
  for (const word of value.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > max && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  return lines
}

/** The group chat every family-plan organiser knows. */
function postChat(ctx: CanvasRenderingContext2D, a: Assets) {
  field(ctx)
  ctx.letterSpacing = '-0.04em'
  text(ctx, 'Správce rodinného', M, 200, { font: `800 72px ${a.family}`, color: INK })
  text(ctx, 'tarifu, 3. prosince:', M, 280, { font: `800 72px ${a.family}`, color: INK })
  ctx.letterSpacing = '0px'

  // the chat window
  const cx = M
  const cw = W - 2 * M
  const top = 340
  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = 'rgba(5,11,26,0.12)'
  ctx.shadowBlur = 50
  ctx.shadowOffsetY = 18
  roundRect(ctx, cx, top, cw, 800, 40)
  ctx.fill()
  ctx.shadowColor = 'transparent'

  ctx.fillStyle = '#f3f5f9'
  roundRect(ctx, cx, top, cw, 110, 40)
  ctx.fill()
  ctx.fillRect(cx, top + 70, cw, 40)
  planTile(ctx, a, 'spotify', cx + 32, top + 22, 66)
  text(ctx, 'Spotify rodinka', cx + 120, top + 58, { font: `700 34px ${a.family}`, color: INK })
  text(ctx, '6 členů', cx + 120, top + 92, { font: `500 24px ${a.family}`, color: MUTED })

  const font = `500 32px ${a.family}`
  let y = top + 150
  const bubble = (msg: string, mine: boolean, who?: string) => {
    const lines = wrap(ctx, msg, font, 560)
    const width = Math.max(...lines.map((l) => ctx.measureText(l).width)) + 56
    const height = lines.length * 42 + 34
    const x = mine ? cx + cw - 36 - width : cx + 36
    if (who) {
      text(ctx, who, x + 8, y + 4, { font: `600 22px ${a.family}`, color: MUTED })
      y += 14
    }
    ctx.fillStyle = mine ? BRAND : '#eef1f6'
    roundRect(ctx, x, y, width, height, 28)
    ctx.fill()
    lines.forEach((l, i) =>
      text(ctx, l, x + 28, y + 46 + i * 42, { font, color: mine ? '#00251a' : INK }),
    )
    y += height + 18
  }
  const note = (msg: string) => {
    text(ctx, msg, cx + cw / 2, y + 22, { font: `500 23px ${a.family}`, color: MUTED, align: 'center' })
    y += 52
  }

  bubble('Ahoj, kdo ještě neposlal těch 50 Kč za prosinec?', true)
  note('Zobrazeno: Petr, Klára, Jakub, Ondra, Bára')
  bubble('Vidím vás.', true)
  bubble('jj pošlu večer', false, 'Ondra')
  note('o 3 týdny později')
  bubble('Ondro.', true)

  text(ctx, 'V Ušetři vidíš, kdo zaplatil. Bez honění.', M, 1200, {
    font: `600 34px ${a.family}`,
    color: INK,
  })
  footer(ctx, a)
}

/** Lock screen on the 1st: four charges before breakfast. */
function postNotif(ctx: CanvasRenderingContext2D, a: Assets) {
  darkField(ctx)
  const total = PLANS.reduce((n, p) => n + p.full, 0)
  const shared = PLANS.reduce((n, p) => n + share(p), 0)

  text(ctx, 'pondělí 1. prosince', W / 2, 170, {
    font: `600 34px ${a.family}`,
    color: 'rgba(255,255,255,0.7)',
    align: 'center',
  })
  ctx.letterSpacing = '-0.04em'
  text(ctx, '7:02', W / 2, 330, { font: `700 170px ${a.family}`, color: '#ffffff', align: 'center' })
  ctx.letterSpacing = '0px'

  const x = M
  const w = W - 2 * M
  PLANS.forEach((plan, i) => {
    const y = 410 + i * 150
    ctx.fillStyle = 'rgba(255,255,255,0.11)'
    roundRect(ctx, x, y, w, 128, 34)
    ctx.fill()
    ctx.fillStyle = '#ffffff'
    roundRect(ctx, x + 24, y + 24, 80, 80, 22)
    ctx.fill()
    planTile(ctx, a, plan.key, x + 24, y + 24, 80)
    text(ctx, 'Platba kartou', x + 128, y + 54, { font: `700 30px ${a.family}`, color: '#ffffff' })
    text(ctx, `${plan.name.split(' ')[0]} · −${czk(plan.full)} Kč`, x + 128, y + 96, {
      font: `500 30px ${a.family}`,
      color: 'rgba(255,255,255,0.7)',
    })
    text(ctx, 'teď', x + w - 30, y + 54, {
      font: `500 24px ${a.family}`,
      color: 'rgba(255,255,255,0.45)',
      align: 'right',
    })
  })

  ctx.letterSpacing = '-0.03em'
  text(ctx, `−${czk(total)} Kč`, W / 2, 1100, { font: `800 76px ${a.family}`, color: '#ffffff', align: 'center' })
  ctx.letterSpacing = '0px'
  text(ctx, `ještě před snídaní. Ve skupinách ${czk(shared)} Kč.`, W / 2, 1160, {
    font: `500 32px ${a.family}`,
    color: BRAND,
    align: 'center',
  })
  footer(ctx, a, true)
}

/** One dry statistic, one honest comparison. */
function postStat(ctx: CanvasRenderingContext2D, a: Assets) {
  const plan = PLANS[0]
  const used = Math.round(100 / plan.seats)
  field(ctx)
  kicker(ctx, a, 'Statistika, o kterou nikdo nežádal', 200)

  ctx.letterSpacing = '-0.06em'
  text(ctx, `${used} %`, M - 8, 470, { font: `800 300px ${a.family}`, color: INK })
  ctx.letterSpacing = '0px'

  ;['Tolik ze Spotify Family využíváš,', 'když ho platíš sám. Jedno místo', `ze ${plan.seats}.`].forEach((line, i) =>
    text(ctx, line, M, 570 + i * 54, { font: `500 40px ${a.family}`, color: MUTED }),
  )

  // six seats as a bar, one lit
  const gap = 14
  const seg = (W - 2 * M - gap * (plan.seats - 1)) / plan.seats
  for (let i = 0; i < plan.seats; i++) {
    ctx.fillStyle = i === 0 ? BRAND : rgba('#050b1a', 0.07)
    roundRect(ctx, M + i * (seg + gap), 760, seg, 40, 20)
    ctx.fill()
  }

  text(ctx, 'Zhruba jako permanentka do fitka.', M, 900, { font: `700 44px ${a.family}`, color: INK })
  text(ctx, 'Rozdíl je, že tohle jde spravit.', M, 960, { font: `700 44px ${a.family}`, color: BRAND })

  const mascot = a.mascots.think
  if (mascot) ctx.drawImage(mascot, W - M - 230, 980, 230, 230)
  footer(ctx, a)
}

/** Red flags / green flags, the format people actually save. */
function postFlags(ctx: CanvasRenderingContext2D, a: Assets) {
  field(ctx)
  kicker(ctx, a, 'Než někomu pošleš peníze', 190)
  ctx.letterSpacing = '-0.04em'
  text(ctx, 'Red flags', M, 300, { font: `800 84px ${a.family}`, color: '#d63b2f' })
  ctx.letterSpacing = '0px'

  const flag = (x: number, y: number, color: string) => {
    ctx.fillStyle = INK
    roundRect(ctx, x, y - 34, 5, 44, 2)
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(x + 5, y - 34)
    ctx.lineTo(x + 38, y - 24)
    ctx.lineTo(x + 5, y - 12)
    ctx.closePath()
    ctx.fill()
  }
  const list = (items: string[], y0: number, color: string) => {
    items.forEach((item, i) => {
      const y = y0 + i * 70
      flag(M, y, color)
      text(ctx, item, M + 60, y, { font: `500 36px ${a.family}`, color: INK })
    })
  }

  list(['Chce tvoje heslo nebo kód z SMS.', 'Chce zaplatit rovnou celý rok.', 'Nemá žádný kontakt.', '„Rychle, zbývá poslední místo!“'], 390, '#d63b2f')

  ctx.strokeStyle = LINE
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(M, 680)
  ctx.lineTo(W - M, 680)
  ctx.stroke()

  ctx.letterSpacing = '-0.04em'
  text(ctx, 'Green flags', M, 790, { font: `800 84px ${a.family}`, color: '#00a676' })
  ctx.letterSpacing = '0px'
  list(['Nejdřív pozve, pak chce peníze.', 'Má propojený Instagram.', 'Začnete jedním měsícem.'], 880, BRAND)

  footer(ctx, a)
}

/** Job ad parody: the unpaid role of family-plan organiser. */
function postJob(ctx: CanvasRenderingContext2D, a: Assets) {
  darkField(ctx)
  const x = M
  const w = W - 2 * M

  ctx.fillStyle = '#ffffff'
  roundRect(ctx, x, 130, w, 1000, 36)
  ctx.fill()

  const ix = x + 56
  ctx.fillStyle = rgba('#d63b2f', 0.12)
  roundRect(ctx, ix, 186, 190, 52, 26)
  ctx.fill()
  ctx.letterSpacing = '0.14em'
  text(ctx, 'HLEDÁME', ix + 95, 222, { font: `800 24px ${a.family}`, color: '#d63b2f', align: 'center' })
  ctx.letterSpacing = '-0.035em'
  text(ctx, 'Správce rodinného', ix, 330, { font: `800 66px ${a.family}`, color: INK })
  text(ctx, 'tarifu', ix, 404, { font: `800 66px ${a.family}`, color: INK })
  ctx.letterSpacing = '0px'
  text(ctx, 'plný úvazek · navždy · na dálku', ix, 456, { font: `500 30px ${a.family}`, color: MUTED })

  const section = (title: string, items: string[], y: number) => {
    text(ctx, title, ix, y, { font: `700 28px ${a.family}`, color: MUTED })
    items.forEach((item, i) => {
      ctx.fillStyle = BRAND
      roundRect(ctx, ix, y + 34 + i * 56, 12, 12, 6)
      ctx.fill()
      text(ctx, item, ix + 32, y + 48 + i * 56, { font: `500 34px ${a.family}`, color: INK })
    })
  }
  section('NÁPLŇ PRÁCE', ['zaplatit celý tarif ze svého', 'každý měsíc psát pěti lidem o 50 Kč', 'tvářit se, že ti to nevadí'], 550)
  section('BENEFITY', ['žádné'], 790)

  text(ctx, 'MZDA', ix, 940, { font: `700 28px ${a.family}`, color: MUTED })
  ctx.letterSpacing = '-0.04em'
  text(ctx, '0 Kč', ix, 1030, { font: `800 90px ${a.family}`, color: INK })
  ctx.letterSpacing = '0px'

  text(ctx, 'Nebo si to ulehči: QR platby a přehled, kdo zaplatil.', W / 2, 1200, {
    font: `600 30px ${a.family}`,
    color: '#ffffff',
    align: 'center',
  })
  footer(ctx, a, true)
}

const POSTS = [
  {
    id: 'cena',
    label: 'Cenový šok',
    paint: postPriceShock,
    caption: `Spotify Family stojí 299 Kč měsíčně. Rozdělený mezi 6 lidí vyjde na 50 Kč.

Za rok je to rozdíl 2 988 Kč — a posloucháš přesně to samé.

Každý má svůj účet, svoje heslo, svoje playlisty. Nesdílí se přihlašovací údaje, sdílí se tarif.

Pozn.: rodinný tarif Spotify počítá s jednou domácností.

👉 usetri.app`,
  },
  {
    id: 'cenik',
    label: 'Ceník služeb',
    paint: postPriceTable,
    caption: `Čtyři nejčastější předplatná a to, co za ně platíš, když je táhneš sám.

Spotify Family — 299 → 50 Kč
YouTube Premium — 459 → 77 Kč
Netflix Premium — 419 → 105 Kč
Disney+ Standard — 219 → 110 Kč

Ceny ověřené k září 2026. Počet míst odpovídá tomu, co poskytovatel skutečně prodává — ne tomu, co se píše po internetu.

Kolik měsíčně necháš za předplatné ty? Napiš do komentářů.

👉 usetri.app`,
  },
  {
    id: 'kroky',
    label: 'Jak to funguje',
    paint: postSteps,
    caption: `Tři kroky, nic víc.

1. Najdeš službu a připojíš se k volnému místu v tarifu.
2. Platíš svůj podíl jednou měsíčně přímo organizátorovi, QR kódem z banky.
3. Používáš. Vlastní účet, vlastní heslo, vlastní profil.

Žádné posílání hesel. Žádné upomínání kamarádů. Žádné trapné zprávy na konci měsíce.

👉 usetri.app`,
  },
  {
    id: 'bezpeci',
    label: 'Přímá platba',
    paint: postSafety,
    caption: `Největší obava u sdíleného předplatného: pošlu peníze a přístup nedorazí.

Ušetři je jen místo, kde se lidi najdou. Peníze nepřijímáme ani nepřeposíláme — platíš přímo organizátorovi QR kódem ze své banky.

Proto plať jen lidem, kterým věříš, a začni klidně jedním měsícem.

👉 usetri.app`,
  },
  {
    id: 'oznac',
    label: 'Označ kámoše',
    paint: postTag,
    caption: `Každá parta má jednoho. Víš, koho myslím 👀

Označ ho v komentářích. A pak si rozdělte Netflix tak, aby nikdo nikomu nic nedlužil — každý platí svůj podíl rovnou správci tarifu.

👉 usetri.app`,
  },
  {
    id: 'pov',
    label: 'POV: platíš sám',
    paint: postPov,
    caption: `POV: platíš Spotify Family za 299 Kč měsíčně… a posloucháš jen ty 🫠

Tarif je pro 6 lidí. Těch 5 prázdných míst platíš taky.

V Ušetři je nabídneš ostatním a tvůj podíl spadne na 50 Kč.

👉 usetri.app`,
  },
  {
    id: 'uctenka',
    label: 'Účtenka za rok',
    paint: postReceipt,
    caption: `Sečetl sis někdy, kolik tě předplatné stojí za rok? 🧾

Spotify, YouTube, Netflix a Disney+ dohromady: 16 752 Kč.
Ve skupinách: 4 104 Kč.

Rozdíl 12 648 Kč. Za úplně stejný obsah.

Ceny ověřené k září 2026.

👉 usetri.app`,
  },
  {
    id: 'aneb',
    label: 'A nebo B?',
    paint: postThisOrThat,
    caption: `Stejný YouTube Premium, stejná videa bez reklam.

A) 459 Kč měsíčně sám
B) 77 Kč měsíčně ve skupině

Napiš do komentářů A nebo B 👇

👉 usetri.app`,
  },
  {
    id: 'utrata',
    label: 'Co s penězi',
    paint: postSpend,
    caption: `4 584 Kč ročně. Tolik ti zůstane, když si YouTube Premium rozdělíš s dalšími 5 lidmi.

To je zhruba 30 kebabů, 15× kino nebo víkend na horách 🏔️

Na co bys to dal ty?

👉 usetri.app`,
  },
  {
    id: 'chat',
    label: 'Skupinový chat',
    paint: postChat,
    caption: `Ondro, víme o tobě.

Kdo někdy spravoval rodinný Spotify, zná tenhle chat nazpaměť. V Ušetři každý zaplatí přes QR a ty jen vidíš, kdo už má hotovo.

Označ svého Ondru 👇

👉 usetri.app`,
  },
  {
    id: 'notifikace',
    label: 'Ráno 1. v měsíci',
    paint: postNotif,
    caption: `Prvního v měsíci ti banka napíše dřív než kdokoli jiný.

Spotify, YouTube, Netflix, Disney+. Dohromady 1 396 Kč, a to ještě nemáš kafe.

Stejné tarify ve skupinách vyjdou na 342 Kč. Ceny ověřené k září 2026.

👉 usetri.app`,
  },
  {
    id: 'statistika',
    label: 'Statistika 17 %',
    paint: postStat,
    caption: `Spotify Family je pro 6 lidí. Když ho platíš sám, využíváš z něj 17 %.

Pořád líp než permanentka, kterou jsi naposledy použil v září. Ale ta se rozdělit nedá. Tohle jo.

👉 usetri.app`,
  },
  {
    id: 'flags',
    label: 'Red flags',
    paint: postFlags,
    caption: `Ušetři jen propojuje lidi. Peníze posíláš napřímo, takže je dobré vědět, komu.

Red flags:
– chce heslo nebo kód z SMS
– chce zaplatit rovnou celý rok
– nemá žádný kontakt
– tlačí na čas

Green flags:
– nejdřív tě pozve, pak chce peníze
– má propojený Instagram
– začnete jedním měsícem

Ulož si to na později.

👉 usetri.app`,
  },
  {
    id: 'inzerat',
    label: 'Inzerát',
    paint: postJob,
    caption: `Nejhůř placená práce v Česku? Správce rodinného tarifu.

Platíš celé předplatné, pak měsíc honíš lidi o padesátku a ještě se u toho musíš usmívat.

V Ušetři platí každý svůj podíl přes QR a ty vidíš, kdo už zaplatil. Ondra se pořád může vymlouvat, ale aspoň to budeš vědět dřív.

👉 usetri.app`,
  },
  {
    id: 'cta',
    label: 'Výzva k akci',
    paint: postCta,
    caption: `Ušetři. Plať jen svůj podíl.

Spoj se s lidmi, rozdělte si rodinné tarify a plať zlomek ceny za služby, které už stejně používáš.

Spouštíme. Odkaz v biu.

👉 usetri.app`,
  },
] as const

/* ---------------- studio ---------------- */

function PostCard({
  post,
  assets,
}: {
  post: (typeof POSTS)[number]
  assets: Assets | null
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<'idle' | 'done'>('idle')
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx || !assets) return
    post.paint(ctx, assets)
  }, [post, assets])

  const download = async () => {
    const source = canvas.current
    if (!source) return
    await downloadCanvas(source, `usetri-post-${post.id}-${W}x${H}.png`)
    setState('done')
    window.setTimeout(() => setState('idle'), 1800)
  }

  const copy = async () => {
    await navigator.clipboard.writeText(`${post.caption}

${TAGS}`)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="flex flex-col gap-3">
      <canvas
        ref={canvas}
        width={W}
        height={H}
        className="w-full rounded-2xl border border-border shadow-sm"
        style={{ aspectRatio: `${W} / ${H}` }}
      />
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-navy-deep">{post.label}</span>
        <button
          onClick={() => void download()}
          disabled={!assets}
          className="flex items-center gap-1.5 rounded-lg bg-navy-deep/5 hover:bg-navy-deep/10 disabled:opacity-40 px-3 py-1.5 text-[11.5px] font-semibold text-navy-deep transition"
        >
          {state === 'done' ? <Check className="h-3.5 w-3.5 text-brand" /> : <Download className="h-3.5 w-3.5" />}
          {state === 'done' ? 'staženo' : 'PNG'}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-white p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[11px] uppercase tracking-[0.18em] text-fg-muted">Popisek</span>
          <button
            onClick={() => void copy()}
            className="flex items-center gap-1.5 rounded-lg bg-navy-deep/5 hover:bg-navy-deep/10 px-3 py-1.5 text-[11.5px] font-semibold text-navy-deep transition"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-brand" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'zkopírováno' : 'Kopírovat'}
          </button>
        </div>
        <p className="text-[13.5px] text-navy-deep leading-relaxed whitespace-pre-line">{post.caption}</p>
        <p className="text-[12.5px] text-fg-muted leading-relaxed mt-4 pt-4 border-t border-border/70">{TAGS}</p>
      </div>
    </div>
  )
}

export function PostStudio() {
  const mascotHosts = useRef<Partial<Record<MascotMood, HTMLDivElement | null>>>({})
  const glyphHosts = useRef<Partial<Record<PlanKey, HTMLDivElement | null>>>({})
  const [assets, setAssets] = useState<Assets | null>(null)

  const collect = useCallback(async () => {
    const family = await displayFont(800, 200)
    const mascots: Assets['mascots'] = {}
    const glyphs: Assets['glyphs'] = {}

    await Promise.all(
      MOODS.map(async (mood) => {
        const svg = mascotHosts.current[mood]?.querySelector('svg')
        if (svg) mascots[mood] = await rasterize(svg, 420, 420)
      }),
    )
    await Promise.all(
      PLANS.map(async ({ key }) => {
        const svg = glyphHosts.current[key]?.querySelector('svg')
        if (svg) glyphs[key] = await rasterize(svg, 160, 160)
      }),
    )

    setAssets({ mascots, glyphs, family })
  }, [])

  useEffect(() => {
    void collect()
  }, [collect])

  return (
    <div>
      {/* Off-screen sources: the art has to exist as live SVG before it can be rasterised. */}
      <div className="fixed -left-[9999px] top-0" aria-hidden="true">
        {MOODS.map((mood) => (
          <div
            key={mood}
            ref={(el) => {
              mascotHosts.current[mood] = el
            }}
          >
            <Mascot size={420} mood={mood} holds={mood === 'cheer' ? 'coin' : mood === 'think' ? 'bag' : undefined} still />
          </div>
        ))}
        {PLANS.map((plan) => {
          const Glyph = GLYPHS[plan.key]
          return (
            <div
              key={plan.key}
              ref={(el) => {
                glyphHosts.current[plan.key] = el
              }}
              style={{ color: plan.color, width: 160, height: 160 }}
            >
              <Glyph className="h-full w-full" />
            </div>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-8">
        {POSTS.map((post) => (
          <PostCard key={post.id} post={post} assets={assets} />
        ))}
      </div>
    </div>
  )
}
