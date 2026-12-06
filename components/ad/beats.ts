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

export interface Video {
  id: string
  label: string
  /** What the video is for, shown under the picker. */
  note: string
  beats: Beat[]
}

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
    label: 'Honění plateb',
    note: 'Pro správce tarifů. Vtip o kamarádovi, co pořád „pošle večer“.',
    beats: [
      {
        screen: 'home',
        ms: 2600,
        kicker: 'Každý měsíc',
        head: tok('„Kdo ještě neposlal těch 50 Kč?“', ['50', 'Kč']),
        sub: 'Zobrazeno: 5 lidí. Odpověděl nikdo.',
        mood: 'think',
      },
      {
        screen: 'home',
        ms: 2400,
        kicker: 'O tři týdny později',
        head: tok('Ondra pořád „pošle večer“.', ['večer']),
        sub: 'Všichni máme svého Ondru.',
        mood: 'search',
      },
      {
        screen: 'escrow',
        ms: 3000,
        kicker: 'V Ušetři',
        head: tok('Každý zaplatí sám přes QR.', ['QR']),
        sub: 'Rovnou z banky na tvůj účet. Bez prostředníka.',
        mood: 'wave',
        holds: 'bag',
      },
      {
        screen: 'payment',
        ms: 3000,
        kicker: 'Přehled',
        head: tok('Hned vidíš, kdo má zaplaceno.', ['zaplaceno']),
        sub: 'A kdo je Ondra.',
        mood: 'cheer',
      },
      outro,
    ],
  },
  {
    id: 'prvniho',
    label: '1. v měsíci',
    note: 'Ráno, kdy chodí všechny platby. Krátké, na Reels.',
    beats: [
      {
        screen: 'home',
        ms: 2600,
        kicker: '1. den v měsíci, 7:02',
        head: tok('Spotify. YouTube. Netflix. Disney+.', ['Netflix']),
        sub: '−1 396 Kč ještě před snídaní.',
        mood: 'think',
      },
      {
        screen: 'catalog',
        ms: 2800,
        kicker: 'Přitom',
        head: tok('Rodinné tarify mají volná místa.', ['volná', 'místa']),
        sub: 'Najdi lidi, co platí to samé.',
        mood: 'search',
      },
      {
        screen: 'savings',
        ms: 3200,
        kicker: 'Ve skupinách',
        head: tok('Stejné služby za 342 Kč.', ['342', 'Kč']),
        sub: 'Ceny ověřené k září 2026.',
        mood: 'cheer',
        holds: 'coin',
      },
      outro,
    ],
  },
  {
    id: 'prazdna-mista',
    label: 'Prázdná místa',
    note: 'POV pro lidi, co platí rodinný tarif sami.',
    beats: [
      {
        screen: 'home',
        ms: 2600,
        kicker: 'POV',
        head: tok('Platíš Spotify Family pro 6 lidí.', ['6', 'lidí']),
        sub: 'Posloucháš jen ty.',
        mood: 'think',
      },
      {
        screen: 'home',
        ms: 2400,
        kicker: 'Realita',
        head: tok('5 míst. Zaplacených. Prázdných.', ['Prázdných']),
        sub: 'Každý měsíc 249 Kč do vzduchu.',
        mood: 'search',
      },
      {
        screen: 'create',
        ms: 3000,
        kicker: 'Tak je nabídni',
        head: tok('Nabídka za minutu, lidi se ozvou.', ['minutu']),
        sub: 'Počet míst hlídáme podle tarifu.',
        mood: 'wave',
      },
      {
        screen: 'savings',
        ms: 3000,
        kicker: 'Výsledek',
        head: tok('Tvůj Spotify za 50 Kč.', ['50', 'Kč']),
        sub: 'Stejný účet, stejné playlisty.',
        mood: 'cheer',
        holds: 'coin',
      },
      outro,
    ],
  },
]

/** The original ad, kept for anything that still imports the single timeline. */
export const beats = VIDEOS[0].beats

export const totalMsOf = (list: Beat[]) => list.reduce((sum, b) => sum + b.ms, 0)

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
