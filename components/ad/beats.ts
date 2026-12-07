import type { MascotMood } from '@/components/illustrations/Mascot'

/** Which in-phone screen a beat shows. */
export type ScreenKey =
  | 'home'
  | 'catalog'
  | 'escrow'
  | 'payment'
  | 'savings'
  | 'create'
  | 'contacts'
  | 'rules'
  | 'brand'

/** Headlines are tokenised so words can stagger in and accents can be painted. */
export type Token = { t: string; hl?: boolean }

export interface Beat {
  screen: ScreenKey
  /** How long this beat holds, in milliseconds. */
  ms: number
  kicker: string
  head: Token[]
  sub?: string
  mood: MascotMood
  holds?: 'coin' | 'bag'
}

/** Full-frame scenes that don't use the phone at all (see scenes.tsx). */
export type SceneId = 'chat' | 'lock' | 'seats'

interface VideoBase {
  id: string
  label: string
  /** What the video is for, shown under the picker. */
  note: string
}

/** The original format: headline on the left, the app in a phone on the right. */
export interface PhoneVideo extends VideoBase {
  kind: 'phone'
  beats: Beat[]
}

/** A bespoke full-frame scene driven by the clock, with its own sound cues. */
export interface SceneVideo extends VideoBase {
  kind: 'scene'
  scene: SceneId
  ms: number
  cues: { at: number; cue: ScreenKey }[]
}

export type Video = PhoneVideo | SceneVideo

const tok = (line: string, highlight: string[] = []): Token[] =>
  line.split(' ').map((t) => ({ t, hl: highlight.includes(t.replace(/[,.?!]/g, '')) }))

const outro: Beat = { screen: 'brand', ms: 4200, kicker: '', head: [], mood: 'cheer', holds: 'coin' }

/**
 * Every claim here has to be true of the product today: Ušetři only connects
 * people, takes no fee, never holds money, and payments go member → organiser by QR.
 */
export const VIDEOS: Video[] = [
  {
    id: 'uvod',
    kind: 'phone',
    label: 'Úvod',
    note: 'Co je Ušetři, za 20 s. Na první seznámení.',
    beats: [
      {
        screen: 'home',
        ms: 2800,
        kicker: 'Ušetři',
        head: tok('Platíš předplatné sám?', ['sám']),
        sub: 'Spotify, Netflix, Disney+ — plná cena každý měsíc.',
        mood: 'wave',
      },
      {
        screen: 'catalog',
        ms: 2800,
        kicker: 'Najdi skupinu',
        head: tok('Najdi lidi, co platí to samé.', ['to', 'samé']),
        sub: 'Rodinný tarif má volná místa. Stačí je obsadit.',
        mood: 'search',
      },
      {
        screen: 'escrow',
        ms: 3400,
        kicker: 'Přímá platba',
        head: tok('Platíš přímo organizátorovi, žádný prostředník.', ['přímo']),
        sub: 'QR platba z tvé banky. My peníze nedržíme.',
        mood: 'think',
        holds: 'bag',
      },
      {
        screen: 'payment',
        ms: 2800,
        kicker: 'Každý měsíc',
        head: tok('Přehled plateb na jednom místě.', ['jednom', 'místě']),
        sub: 'Kdo zaplatil a kdo ne — bez dohledávání.',
        mood: 'cheer',
      },
      {
        screen: 'savings',
        ms: 3400,
        kicker: 'Výsledek',
        head: tok('Ušetři až 4 320 Kč ročně.', ['4', '320', 'Kč']),
        sub: 'Stejné služby. Zlomek ceny.',
        mood: 'cheer',
        holds: 'coin',
      },
      outro,
    ],
  },
  {
    id: 'nabidka',
    kind: 'phone',
    label: 'Založ nabídku',
    note: 'Pro ty, kdo už rodinný tarif platí. Jak z něj udělat levnější.',
    beats: [
      {
        screen: 'home',
        ms: 2800,
        kicker: 'Máš rodinný tarif?',
        head: tok('Platíš 299 Kč a máš volná místa?', ['volná', 'místa']),
        sub: 'Spotify Family pokryje 6 lidí. Ty ho používáš sám.',
        mood: 'think',
      },
      {
        screen: 'create',
        ms: 3400,
        kicker: 'Nabídni místo',
        head: tok('Nabídku založíš za minutu.', ['minutu']),
        sub: 'Počet míst hlídáme podle tarifu. Cenu dopočítáme.',
        mood: 'search',
      },
      {
        screen: 'catalog',
        ms: 2800,
        kicker: 'Lidi se přidají',
        head: tok('Ostatní tě najdou v sekci Objevit.', ['Objevit']),
        sub: 'Nebo pošli odkaz kamarádům.',
        mood: 'wave',
      },
      {
        screen: 'escrow',
        ms: 3200,
        kicker: 'Platby',
        head: tok('Podíl ti chodí rovnou na účet.', ['na', 'účet']),
        sub: 'QR platba od člena k tobě. Bez poplatku, bez prostředníka.',
        mood: 'cheer',
        holds: 'bag',
      },
      {
        screen: 'savings',
        ms: 3000,
        kicker: 'Výsledek',
        head: tok('Tvůj Spotify za 50 Kč měsíčně.', ['50', 'Kč']),
        sub: 'Zbytek zaplatí ostatní v tarifu.',
        mood: 'cheer',
        holds: 'coin',
      },
      outro,
    ],
  },
  {
    id: 'bezpecne',
    kind: 'phone',
    label: 'Bezpečně',
    note: 'Upřímně o rizicích: jsme jen prostředník. Buduje důvěru.',
    beats: [
      {
        screen: 'home',
        ms: 2800,
        kicker: 'Upřímně',
        head: tok('Ušetři je jen místo, kde se lidi najdou.', ['najdou']),
        sub: 'Peníze nepřijímáme, nedržíme ani nepřeposíláme.',
        mood: 'think',
      },
      {
        screen: 'contacts',
        ms: 3200,
        kicker: 'Nejdřív se spoj',
        head: tok('Napiš si s organizátorem dřív, než zaplatíš.', ['dřív']),
        sub: 'Instagram, Facebook nebo e-mail přímo u nabídky.',
        mood: 'wave',
      },
      {
        screen: 'rules',
        ms: 3800,
        kicker: 'Pravidla',
        head: tok('Zaplať až ve chvíli, kdy ti to funguje.', ['funguje']),
        sub: 'Začni jedním měsícem. Heslo nikdy nikomu.',
        mood: 'think',
        holds: 'bag',
      },
      {
        screen: 'escrow',
        ms: 3000,
        kicker: 'Přímá platba',
        head: tok('QR kódem rovnou organizátorovi.', ['rovnou']),
        sub: 'Oba vidíte, co je zaplacené.',
        mood: 'cheer',
      },
      outro,
    ],
  },
  {
    id: 'ondra',
    kind: 'scene',
    scene: 'chat',
    label: 'Honění plateb',
    note: 'Skupinový chat, kde nikdo neplatí. Celoobrazovkový, na Reels.',
    ms: 17000,
    cues: [
      { at: 900, cue: 'catalog' },
      { at: 4300, cue: 'catalog' },
      { at: 5300, cue: 'catalog' },
      { at: 6400, cue: 'home' },
      { at: 7900, cue: 'catalog' },
      { at: 8600, cue: 'catalog' },
      { at: 9300, cue: 'escrow' },
      { at: 10100, cue: 'catalog' },
      { at: 11200, cue: 'payment' },
      { at: 13100, cue: 'savings' },
      { at: 14200, cue: 'brand' },
    ],
  },
  {
    id: 'prvniho',
    kind: 'scene',
    scene: 'lock',
    label: '1. v měsíci',
    note: 'Zamčený telefon, platby padají jedna za druhou. Krátké a úderné.',
    ms: 14500,
    cues: [
      { at: 900, cue: 'escrow' },
      { at: 2000, cue: 'escrow' },
      { at: 3100, cue: 'escrow' },
      { at: 4200, cue: 'escrow' },
      { at: 7000, cue: 'savings' },
      { at: 11300, cue: 'brand' },
    ],
  },
  {
    id: 'prazdna-mista',
    kind: 'scene',
    scene: 'seats',
    label: 'Prázdná místa',
    note: 'Kinetický text: 6 míst, platíš sám, pak se zaplní a cena padá.',
    ms: 15500,
    cues: [
      { at: 0, cue: 'home' },
      { at: 2800, cue: 'catalog' },
      { at: 7600, cue: 'payment' },
      { at: 8300, cue: 'payment' },
      { at: 9000, cue: 'payment' },
      { at: 9700, cue: 'payment' },
      { at: 10400, cue: 'payment' },
      { at: 11200, cue: 'savings' },
      { at: 12600, cue: 'brand' },
    ],
  },
]

/** The original ad, kept for anything that still imports the single timeline. */
export const beats = (VIDEOS[0] as PhoneVideo).beats

export const totalMsOf = (list: Beat[]) => list.reduce((sum, b) => sum + b.ms, 0)

export const videoLength = (video: Video) => (video.kind === 'scene' ? video.ms : totalMsOf(video.beats))

/** Elapsed time on the loop -> which beat is on screen. */
export function beatAt(list: Beat[], elapsed: number) {
  let t = elapsed % totalMsOf(list)
  for (let i = 0; i < list.length; i++) {
    if (t < list[i].ms) return { index: i, progress: t / list[i].ms }
    t -= list[i].ms
  }
  return { index: list.length - 1, progress: 1 }
}

export const videoById = (id: string | undefined) => VIDEOS.find((v) => v.id === id) ?? VIDEOS[0]
