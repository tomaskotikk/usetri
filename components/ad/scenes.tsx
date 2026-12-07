'use client'

/**
 * Full-frame ad scenes that don't use the phone mockup at all. Each one is a
 * pure function of the clock `t` (ms since the loop started): what's on screen is
 * decided by `t`, and framer-motion animates each piece in as it mounts, so the
 * motion stays smooth even though the clock only ticks at 20 fps.
 *
 * Every claim still has to be true of the product: Ušetři only connects people,
 * takes no fee, never holds money, and members pay the organiser by QR.
 */

import { useEffect, type ReactNode } from 'react'
import { AnimatePresence, animate, motion, useAnimate, useMotionValue, useTransform } from 'framer-motion'
import { Check, Clock3, Landmark } from 'lucide-react'
import { Mascot } from '../illustrations/Mascot'
import { SpotifyGlyph } from '../illustrations/BrandGlyphs'
import { Wordmark } from '../brand/marks'
import type { SceneId } from './beats'
import { CANVAS, type AdFormat } from './AdScene'

const ease = [0.16, 1, 0.3, 1] as const
const spring = { type: 'spring', stiffness: 420, damping: 26 } as const
const DARK = 'linear-gradient(155deg, #050b1a 0%, #0d1b36 52%, #0b3a34 100%)'
const czk = (n: number) => Math.round(n).toLocaleString('cs-CZ')

type SceneProps = { t: number; format: AdFormat }

/** A number that rolls to its new value instead of jumping. */
function Roll({ value, prefix = '', suffix = '' }: { value: number; prefix?: string; suffix?: string }) {
  const mv = useMotionValue(value)
  const label = useTransform(mv, (v) => `${prefix}${czk(v)}${suffix}`)
  useEffect(() => {
    const controls = animate(mv, value, { duration: 0.75, ease })
    return () => controls.stop()
  }, [mv, value])
  return <motion.span className="tabular-nums">{label}</motion.span>
}

/** Same closing card for every scene: Ušetřílek, the wordmark, the address. */
function EndCard({ format, line }: { format: AdFormat; line: string }) {
  const wide = format === '16:9'
  return (
    <motion.div
      className="absolute inset-0 z-50 flex flex-col items-center justify-center"
      style={{ background: DARK }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="absolute inset-0 bg-grid-dark" />
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(52% 46% at 50% 40%, rgba(0,217,154,0.24) 0%, rgba(0,217,154,0) 72%)' }}
      />
      <motion.div
        className="relative flex flex-col items-center"
        initial={{ scale: 0.85, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.25, duration: 0.8, ease }}
      >
        <Mascot size={wide ? 280 : 340} mood="cheer" holds="coin" className="drop-shadow-[0_30px_50px_rgba(0,0,0,0.45)]" />
        <div className="mt-4">
          <Wordmark size={wide ? 128 : 124} tone="light" />
        </div>
        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8, duration: 0.6, ease }}
          className={`mt-6 text-center text-white/70 ${wide ? 'text-[34px]' : 'text-[40px] px-16'}`}
        >
          {line}
        </motion.p>
        <motion.span
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.1, ...spring }}
          className={`mt-8 rounded-full bg-brand font-bold text-[#00251a] ${wide ? 'px-10 py-4 text-[34px]' : 'px-12 py-5 text-[40px]'}`}
        >
          usetri.app
        </motion.span>
      </motion.div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ chat */

type Msg = { at: number; mine?: boolean; who?: string; text: string; big?: boolean }

const CHAT: Msg[] = [
  { at: 900, mine: true, text: 'Ahoj lidi 👋 kdo ještě neposlal těch 50 Kč za prosinec?' },
  { at: 4300, mine: true, text: 'Vidím, že to čtete.' },
  { at: 5300, who: 'Ondra', text: 'jj pošlu večer 👍' },
  { at: 7900, mine: true, text: 'Ondro.' },
  { at: 8600, mine: true, text: 'Ondro?' },
  { at: 9300, mine: true, text: 'ONDRO.', big: true },
  { at: 10100, who: 'Ondra', text: 'sorry zapomněl jsem, kolik to bylo?' },
]

const PAYERS = [
  { name: 'Petr', color: '#4ec8ff', at: 11700 },
  { name: 'Klára', color: '#ff8a65', at: 12000 },
  { name: 'Jakub', color: '#b388ff', at: 12300 },
  { name: 'Bára', color: '#ffd54f', at: 12600 },
  { name: 'Ondra', color: '#f06292', at: 13100 },
]

function Typing({ who, size }: { who: string; size: number }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, transition: { duration: 0.15 } }}
      className="flex items-center gap-4 self-start"
    >
      <div className="flex gap-2 rounded-[28px] bg-[#e9edf3] px-6 py-5">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="block rounded-full bg-[#8a94a6]"
            style={{ width: size * 0.32, height: size * 0.32 }}
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.12 }}
          />
        ))}
      </div>
      <span className="text-[#8a94a6]" style={{ fontSize: size * 0.62 }}>
        {who} píše…
      </span>
    </motion.div>
  )
}

function ChatScene({ t, format }: SceneProps) {
  const wide = format === '16:9'
  const fs = wide ? 36 : 46
  const [scope, animateScope] = useAnimate()
  const shout = t >= 9300 && t < 9900

  useEffect(() => {
    if (shout && scope.current) void animateScope(scope.current, { x: [0, -22, 20, -14, 10, -4, 0] }, { duration: 0.45 })
  }, [shout, scope, animateScope])

  const shown = CHAT.filter((m) => t >= m.at)
  const typing = (t >= 2600 && t < 3800) || (t >= 4800 && t < 5300) || (t >= 9700 && t < 10100)

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#f3f5f9]">
      <div className="absolute inset-0 bg-grid-light" />

      <div
        ref={scope}
        className={`absolute flex flex-col bg-white ${
          wide ? 'left-1/2 top-[40px] bottom-[40px] w-[1040px] -translate-x-1/2 rounded-[44px] shadow-[0_40px_120px_rgba(5,11,26,0.16)]' : 'inset-0'
        }`}
      >
        {/* header */}
        <div
          className={`flex items-center gap-6 border-b border-[#e6eaf1] ${wide ? 'px-10 py-7' : 'px-12 pb-8 pt-24'}`}
        >
          <span
            className="grid shrink-0 place-items-center rounded-full bg-[#191414] text-[#1db954]"
            style={{ width: fs * 2.4, height: fs * 2.4 }}
          >
            <SpotifyGlyph className="h-[62%] w-[62%]" />
          </span>
          <div className="min-w-0">
            <p className="font-display font-bold text-navy-deep" style={{ fontSize: fs * 1.05 }}>
              Spotify rodinka 💚
            </p>
            <p className="text-[#8a94a6]" style={{ fontSize: fs * 0.62 }}>
              Petr, Klára, Jakub, Ondra, Bára a ty
            </p>
          </div>
        </div>

        {/* messages, pinned to the bottom like a real chat */}
        <div className={`flex flex-1 flex-col justify-end gap-5 overflow-hidden ${wide ? 'px-10 pb-10' : 'px-12 pb-24'}`}>
          {shown.map((m, i) => (
            <motion.div
              key={m.at}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={spring}
              className={`flex max-w-[78%] flex-col ${m.mine ? 'items-end self-end origin-bottom-right' : 'items-start self-start origin-bottom-left'}`}
            >
              {m.who && (
                <span className="mb-1.5 ml-4 font-semibold text-[#8a94a6]" style={{ fontSize: fs * 0.55 }}>
                  {m.who}
                </span>
              )}
              <span
                className={`rounded-[34px] px-8 py-5 leading-snug ${
                  m.mine ? 'bg-brand text-[#00251a]' : 'bg-[#e9edf3] text-navy-deep'
                } ${m.big ? 'font-display font-extrabold' : 'font-medium'}`}
                style={{ fontSize: m.big ? fs * 2 : fs }}
              >
                {m.text}
              </span>
              {i === 0 && t >= 1700 && (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="mr-3 mt-2 text-[#8a94a6]"
                  style={{ fontSize: fs * 0.52 }}
                >
                  Zobrazeno: Petr, Klára, Jakub, Ondra, Bára
                </motion.span>
              )}
            </motion.div>
          ))}
          <AnimatePresence>{typing && <Typing key="typing" who="Ondra" size={fs} />}</AnimatePresence>
        </div>
      </div>

      {/* the classic time-skip card */}
      <AnimatePresence>
        {t >= 6400 && t < 7700 && (
          <motion.div
            key="later"
            className="absolute inset-0 z-30 grid place-items-center bg-[#050b1a]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <motion.p
              initial={{ scale: 1.25, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease }}
              className="font-display font-extrabold italic tracking-[-0.03em] text-white"
              style={{ fontSize: wide ? 130 : 120 }}
            >
              o 3 týdny později…
            </motion.p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* the fix: everyone pays by QR, the organiser just watches the list fill */}
      <AnimatePresence>
        {t >= 11200 && (
          <motion.div
            key="fix"
            className={`absolute inset-0 z-40 flex ${wide ? 'flex-row items-center gap-20 px-[140px]' : 'flex-col justify-center gap-14 px-[80px]'}`}
            style={{ background: DARK }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            transition={{ duration: 0.7, ease }}
          >
            <div className="absolute inset-0 bg-grid-dark" />
            <div className={`relative ${wide ? 'w-[680px]' : ''}`}>
              <p className="font-semibold uppercase tracking-[0.2em] text-brand" style={{ fontSize: wide ? 24 : 30 }}>
                V Ušetři
              </p>
              <h2
                className="mt-5 font-display font-extrabold leading-[1] tracking-[-0.04em] text-white"
                style={{ fontSize: wide ? 96 : 110 }}
              >
                Vidíš, kdo má <span className="text-brand">zaplaceno.</span>
              </h2>
              <p className="mt-7 text-white/60" style={{ fontSize: wide ? 32 : 38 }}>
                Každý pošle svůj podíl sám přes QR. Ty jen koukáš.
              </p>
            </div>

            <div className={`relative flex flex-col gap-4 rounded-[40px] bg-white p-8 ${wide ? 'w-[760px]' : ''}`}>
              {PAYERS.map((p, i) => {
                const paid = t >= p.at
                return (
                  <motion.div
                    key={p.name}
                    initial={{ opacity: 0, x: 40 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.07, duration: 0.5, ease }}
                    className="flex items-center gap-5 rounded-[26px] bg-[#f3f5f9] px-6 py-4"
                  >
                    <span
                      className="grid h-[68px] w-[68px] place-items-center rounded-full font-display text-[30px] font-bold text-white"
                      style={{ background: p.color }}
                    >
                      {p.name[0]}
                    </span>
                    <span className="flex-1 text-[34px] font-semibold text-navy-deep">{p.name}</span>
                    <span className="text-[30px] font-medium text-[#8a94a6]">50 Kč</span>
                    <motion.span
                      key={paid ? 'paid' : 'wait'}
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={spring}
                      className={`flex items-center gap-2 rounded-full px-5 py-2 text-[26px] font-bold ${
                        paid ? 'bg-brand/20 text-[#007a56]' : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {paid ? <Check className="h-7 w-7" /> : <Clock3 className="h-7 w-7" />}
                      {paid ? 'zaplaceno' : 'čeká'}
                    </motion.span>
                  </motion.div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {t >= 14200 && <EndCard format={format} line="Konec honění plateb." />}
    </div>
  )
}

/* ------------------------------------------------------------------ lock screen */

const CHARGES = [
  { at: 900, name: 'Spotify', amount: 299 },
  { at: 2000, name: 'YouTube Premium', amount: 459 },
  { at: 3100, name: 'Netflix', amount: 419 },
  { at: 4200, name: 'Disney+', amount: 219 },
]
const SHARED = [
  { name: 'Spotify', amount: 50 },
  { name: 'YouTube', amount: 77 },
  { name: 'Netflix', amount: 105 },
  { name: 'Disney+', amount: 110 },
]
const TOTAL = CHARGES.reduce((n, c) => n + c.amount, 0)
const TOTAL_SHARED = SHARED.reduce((n, c) => n + c.amount, 0)

function LockScene({ t, format }: SceneProps) {
  const wide = format === '16:9'
  const [scope, animateScope] = useAnimate()
  const landed = CHARGES.filter((c) => t >= c.at)
  const spent = landed.reduce((n, c) => n + c.amount, 0)

  // every charge buzzes the phone
  useEffect(() => {
    if (landed.length && scope.current)
      void animateScope(scope.current, { x: [0, -10, 9, -7, 5, -2, 0] }, { duration: 0.35 })
  }, [landed.length, scope, animateScope])

  const clock = (
    <div className={wide ? '' : 'text-center'}>
      <p className="font-semibold text-white/75" style={{ fontSize: wide ? 36 : 42 }}>
        pondělí 1. prosince
      </p>
      <p
        className="font-display font-bold leading-none tracking-[-0.04em] text-white"
        style={{ fontSize: wide ? 230 : 260 }}
      >
        7:02
      </p>
    </div>
  )

  const counter = landed.length > 0 && (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease }}
      className={wide ? 'mt-16' : 'text-center'}
    >
      <p className="font-display font-extrabold leading-none tracking-[-0.04em] text-[#ff5a4e]" style={{ fontSize: wide ? 150 : 170 }}>
        <Roll value={spent} prefix="−" suffix=" Kč" />
      </p>
      <p className="mt-4 text-white/60" style={{ fontSize: wide ? 34 : 40 }}>
        {t >= 5400 ? 'a to ještě nemáš kafe.' : 'odepsáno od rána'}
      </p>
    </motion.div>
  )

  const notifications = (
    <div className="flex flex-col gap-5" style={{ width: wide ? 820 : '100%' }}>
      {[...landed].reverse().map((c) => (
        <motion.div
          key={c.name}
          layout
          initial={{ opacity: 0, y: -60, scale: 0.92 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={spring}
          className="flex items-center gap-6 rounded-[40px] bg-white/[0.16] px-7 py-6 backdrop-blur-xl"
        >
          <span className="grid h-[88px] w-[88px] shrink-0 place-items-center rounded-[24px] bg-white text-navy-deep">
            <Landmark className="h-11 w-11" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between">
              <p className="text-[32px] font-bold text-white">Banka</p>
              <p className="text-[26px] text-white/50">teď</p>
            </div>
            <p className="text-[32px] text-white/80">
              Platba kartou · {c.name} <span className="font-bold text-white">−{czk(c.amount)} Kč</span>
            </p>
          </div>
        </motion.div>
      ))}
    </div>
  )

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ background: 'linear-gradient(160deg, #1d1450 0%, #0b1730 50%, #08332f 100%)' }}>
      <div className="absolute -left-40 top-20 h-[700px] w-[700px] rounded-full bg-[#6d4aff]/30 blur-[140px]" />
      <div className="absolute -right-40 bottom-0 h-[700px] w-[700px] rounded-full bg-brand/20 blur-[140px]" />

      <div
        ref={scope}
        className={`relative flex h-full ${wide ? 'flex-row items-center justify-between px-[150px]' : 'flex-col items-center px-[70px] pt-[150px]'}`}
      >
        {wide ? (
          <>
            <div>
              {clock}
              {counter}
            </div>
            {notifications}
          </>
        ) : (
          <>
            {clock}
            <div className="mt-20 w-full">{notifications}</div>
            <div className="absolute bottom-[170px] left-0 right-0">{counter}</div>
          </>
        )}
      </div>

      {/* the green wipe: same services, split */}
      <AnimatePresence>
        {t >= 7000 && (
          <motion.div
            key="green"
            className={`absolute inset-0 z-40 flex flex-col justify-center bg-brand text-[#00251a] ${wide ? 'px-[150px]' : 'px-[80px]'}`}
            initial={{ clipPath: 'circle(0% at 50% 100%)' }}
            animate={{ clipPath: 'circle(150% at 50% 100%)' }}
            transition={{ duration: 0.9, ease }}
          >
            <p className="font-semibold uppercase tracking-[0.2em]" style={{ fontSize: wide ? 28 : 34 }}>
              Ve skupinách
            </p>
            <p
              className="mt-4 font-display font-extrabold leading-none tracking-[-0.05em]"
              style={{ fontSize: wide ? 260 : 250 }}
            >
              <Roll value={t >= 7600 ? TOTAL_SHARED : TOTAL} suffix=" Kč" />
            </p>
            <p className="mt-6 font-medium" style={{ fontSize: wide ? 44 : 50 }}>
              měsíčně. Za úplně stejné služby.
            </p>
            <div className="mt-12 flex flex-wrap gap-4">
              {t >= 9800 &&
                SHARED.map((s, i) => (
                  <motion.span
                    key={s.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08, duration: 0.45, ease }}
                    className="rounded-full bg-[#00251a] px-7 py-3 font-semibold text-white"
                    style={{ fontSize: wide ? 32 : 36 }}
                  >
                    {s.name} <span className="text-brand">{s.amount} Kč</span>
                  </motion.span>
                ))}
            </div>
            <p className="mt-10 text-[#00251a]/60" style={{ fontSize: wide ? 24 : 28 }}>
              Podíl při plně obsazeném tarifu. Ceny ověřené k září 2026.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {t >= 11300 && <EndCard format={format} line="Plať jen svůj podíl." />}
    </div>
  )
}

/* ------------------------------------------------------------------ kinetic seats */

const INTRO = [
  { at: 0, text: 'POV:', brand: true },
  { at: 500, text: 'platíš' },
  { at: 1000, text: 'Spotify Family' },
  { at: 1600, text: 'pro 6 lidí.' },
]

const CAPTIONS: { at: number; node: ReactNode }[] = [
  { at: 2800, node: 'Posloucháš jen ty.' },
  {
    at: 5000,
    node: (
      <>
        5 míst. Zaplacených. <span className="text-[#ff5a4e]">Prázdných.</span>
      </>
    ),
  },
  {
    at: 6800,
    node: (
      <>
        Tak je nabídni v <span className="text-brand">Ušetři.</span>
      </>
    ),
  },
  { at: 7600, node: 'Lidi se přidávají…' },
  {
    at: 11200,
    node: (
      <>
        Tvůj Spotify za <span className="text-brand">50 Kč.</span>
      </>
    ),
  },
]

const JOINERS = [
  { at: 7600, initial: 'K', color: '#ff8a65' },
  { at: 8300, initial: 'P', color: '#4ec8ff' },
  { at: 9000, initial: 'J', color: '#b388ff' },
  { at: 9700, initial: 'B', color: '#ffd54f' },
  { at: 10400, initial: 'O', color: '#f06292' },
]

function SeatsScene({ t, format }: SceneProps) {
  const wide = format === '16:9'
  const seat = wide ? 190 : 250
  const filled = 1 + JOINERS.filter((j) => t >= j.at).length
  const price = Math.round(299 / filled)
  const caption = [...CAPTIONS].reverse().find((c) => t >= c.at)
  const alarm = t >= 5000 && t < 7600
  const done = t >= 11200

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#050b1a]">
      <div className="absolute inset-0 bg-grid-dark" />
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(55% 45% at 50% 50%, rgba(0,217,154,0.16) 0%, rgba(0,217,154,0) 70%)' }}
      />

      {/* intro: words punched in one by one */}
      <AnimatePresence>
        {t < 2800 && (
          <motion.div
            key="intro"
            className="absolute inset-0 flex flex-col items-center justify-center text-center"
            exit={{ opacity: 0, y: -120, transition: { duration: 0.45, ease } }}
          >
            {INTRO.filter((w) => t >= w.at).map((w) => (
              <motion.p
                key={w.text}
                initial={{ scale: 1.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                className={`font-display font-extrabold leading-[1.02] tracking-[-0.045em] ${w.brand ? 'text-brand' : 'text-white'}`}
                style={{ fontSize: wide ? 150 : 150 }}
              >
                {w.text}
              </motion.p>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {t >= 2800 && (
        <div className={`absolute inset-0 flex flex-col items-center justify-center ${wide ? 'gap-14' : 'gap-20'}`}>
          <div className="flex items-center justify-center" style={{ height: wide ? 120 : 260 }}>
            <AnimatePresence mode="wait">
              {caption && (
                <motion.p
                  key={caption.at}
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -30, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.45, ease }}
                  className="px-16 text-center font-display font-extrabold leading-[1.05] tracking-[-0.04em] text-white"
                  style={{ fontSize: wide ? 96 : 104 }}
                >
                  {caption.node}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div
            className="grid gap-8"
            style={{ gridTemplateColumns: `repeat(${wide ? 6 : 3}, ${seat}px)` }}
          >
            {Array.from({ length: 6 }).map((_, i) => {
              const joiner = i > 0 ? JOINERS[i - 1] : null
              const taken = i === 0 || (joiner && t >= joiner.at)
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.08, ...spring }}
                  className="relative"
                  style={{ width: seat, height: seat }}
                >
                  {taken ? (
                    <motion.span
                      initial={i === 0 ? false : { scale: 0.3 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 520, damping: 18 }}
                      className="grid h-full w-full place-items-center rounded-full font-display font-extrabold"
                      style={{
                        background: i === 0 ? 'var(--brand)' : joiner!.color,
                        color: i === 0 ? '#00251a' : '#ffffff',
                        fontSize: seat * 0.36,
                      }}
                    >
                      {i === 0 ? 'ty' : joiner!.initial}
                    </motion.span>
                  ) : (
                    <motion.span
                      animate={alarm ? { opacity: [1, 0.45, 1] } : { opacity: 1 }}
                      transition={alarm ? { duration: 0.9, repeat: Infinity } : { duration: 0.2 }}
                      className={`grid h-full w-full place-items-center rounded-full border-[5px] border-dashed font-display font-bold ${
                        alarm ? 'border-[#ff5a4e]/80 text-[#ff5a4e]/80' : 'border-white/25 text-white/30'
                      }`}
                      style={{ fontSize: seat * 0.34 }}
                    >
                      ?
                    </motion.span>
                  )}
                </motion.div>
              )
            })}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0, scale: done ? 1.15 : 1 }}
            transition={{ duration: 0.5, ease }}
            className="text-center"
          >
            <p
              className={`font-display font-extrabold leading-none tracking-[-0.05em] ${done ? 'text-brand' : 'text-white'}`}
              style={{ fontSize: wide ? 120 : 150 }}
            >
              <Roll value={price} suffix=" Kč" />
            </p>
            <p className="mt-3 text-white/55" style={{ fontSize: wide ? 30 : 38 }}>
              měsíčně na osobu
            </p>
          </motion.div>
        </div>
      )}

      {t >= 12600 && <EndCard format={format} line="Zaplacená místa nenechávej prázdná." />}
    </div>
  )
}

const SCENES: Record<SceneId, (p: SceneProps) => ReactNode> = {
  chat: ChatScene,
  lock: LockScene,
  seats: SeatsScene,
}

export function SceneView({ id, t, format }: SceneProps & { id: SceneId }) {
  const Scene = SCENES[id]
  const { w, h } = CANVAS[format]
  return (
    <div style={{ width: w, height: h }} className="relative overflow-hidden">
      <Scene t={t} format={format} />
    </div>
  )
}
