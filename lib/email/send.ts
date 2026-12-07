import { Resend } from 'resend'
import { esc, factsCard, offerCard, render, renderText, siteUrl, type Mail } from './layout'
import { unsubscribeUrl } from './unsubscribe'

const FROM = 'Ušetři <noreply@usetri.app>'

/**
 * Sending must never break the thing that triggered it. A failed welcome e-mail
 * is worth a log line, not a broken sign-up — so everything here resolves.
 */
async function send(to: string, subject: string, mail: Mail) {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.warn('[email] RESEND_API_KEY chybí, e-mail se neodeslal:', subject)
    return
  }

  try {
    const { error } = await new Resend(key).emails.send({
      from: FROM,
      to,
      subject,
      html: render(mail),
      text: renderText(mail),
    })
    if (error) console.error('[email] Resend odmítl zprávu:', error)
  } catch (cause) {
    console.error('[email] Odeslání selhalo:', cause)
  }
}

/**
 * Goes out once, the first time an account actually reaches a session — whether
 * that was a confirmed e-mail sign-up or a Google sign-in.
 */
export function sendWelcome(to: string, name: string | null | undefined, origin?: string | null) {
  const first = name?.trim().split(/\s+/)[0]
  const greeting = first ? `Vítej, ${esc(first)}` : 'Vítej v Ušetři'
  const site = siteUrl(origin)

  return send(to, 'Účet je aktivní — vítej v Ušetři', {
    site,
    heading: greeting,
    intro: 'Účet máš hotový a aktivní. Od téhle chvíle platíš za předplatná jen svůj podíl.',
    points: [
      '<strong>Projdi nabídky</strong> a najdi skupinu s volným místem.',
      '<strong>Nebo založ vlastní</strong>, pokud už nějaký rodinný tarif platíš.',
      '<strong>Plať jen za sebe</strong> — každý má vlastní účet i heslo.',
    ],
    button: { label: 'Přejít do aplikace', href: `${site}/dashboard` },
    reason: 'Tenhle e-mail ti přišel, protože sis právě založil účet na usetri.app.',
  })
}

export type OfferMail = {
  id: string
  service: string
  plan: string
  color: string
  price: number
  fullPrice: number
  free: number
  owner: string
  note: string | null
}

/**
 * "Someone is offering a seat", to everyone who hasn't opted out. Each copy
 * carries its own unsubscribe link (and the one-click header Gmail and Yahoo
 * ask bulk senders for), so it goes out through the batch API, 100 at a time.
 */
export async function sendNewOffer(offer: OfferMail, recipients: { id: string; email: string }[]) {
  const key = process.env.RESEND_API_KEY
  if (!key) {
    console.warn('[email] RESEND_API_KEY chybí, upozornění na nabídku se neodeslala.')
    return 0
  }
  const site = siteUrl()
  const href = `${site}/dashboard/nabidky/${offer.id}`
  const subject = `Nová nabídka: ${offer.service} za ${offer.price.toLocaleString('cs-CZ')} Kč měsíčně`
  const card = offerCard({
    color: offer.color,
    service: esc(offer.service),
    plan: esc(offer.plan),
    price: offer.price,
    fullPrice: offer.fullPrice,
    free: offer.free,
    owner: esc(offer.owner),
    note: offer.note ? esc(offer.note) : null,
  })

  const resend = new Resend(key)
  let sent = 0
  for (let i = 0; i < recipients.length; i += 100) {
    const chunk = recipients.slice(i, i + 100)
    const payload = chunk.map((r) => {
      const unsubscribe = unsubscribeUrl(r.id)
      const mail: Mail = {
        site,
        heading: `${esc(offer.owner)} nabízí volné místo`,
        intro: 'Na Ušetři právě přibyla nová nabídka. Pokud ti dává smysl, ozvi se organizátorovi, než se místa zaplní.',
        card,
        cardText: `${offer.service} (${offer.plan}) – ${offer.price} Kč měsíčně za místo, volných míst: ${offer.free}. Nabízí ${offer.owner}.`,
        points: [
          '<strong>Nejdřív se spoj</strong> s organizátorem přes kontakty u nabídky.',
          '<strong>Plať až potom</strong>, co tě pozve do tarifu a všechno funguje.',
        ],
        button: { label: 'Zobrazit nabídku', href },
        reason: `Chodí ti to, protože máš účet na usetri.app. Nechceš upozornění na nové nabídky? <a href="${unsubscribe}" style="color:#8a93a6;">Odhlásit odběr</a>.`,
      }
      return {
        from: FROM,
        to: r.email,
        subject,
        html: render(mail),
        text: renderText(mail) + `
Odhlásit odběr: ${unsubscribe}`,
        headers: {
          'List-Unsubscribe': `<${unsubscribe}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      }
    })
    try {
      const { error } = await resend.batch.send(payload)
      if (error) console.error('[email] Resend odmítl dávku:', error)
      else sent += chunk.length
    } catch (cause) {
      console.error('[email] Dávka selhala:', cause)
    }
  }
  return sent
}

/** "New account" heads-up for the admins. */
export function sendAdminSignup(
  to: string,
  user: { name: string | null; email: string; provider: string; createdAt: string; total: number | null },
) {
  const site = siteUrl()
  const when = new Date(user.createdAt).toLocaleString('cs-CZ', { timeZone: 'Europe/Prague' })
  const name = user.name?.trim() || 'Bez jména'
  return send(to, `Nový uživatel: ${name}`, {
    site,
    heading: `Nový uživatel na Ušetři 🎉`,
    intro:
      user.total !== null
        ? `Právě se zaregistroval ${esc(name)}. Celkem vás je teď <strong>${user.total.toLocaleString('cs-CZ')}</strong>.`
        : `Právě se zaregistroval ${esc(name)}.`,
    card: factsCard([
      ['Jméno', esc(name)],
      ['E-mail', esc(user.email)],
      ['Přihlášení', user.provider === 'google' ? 'Google' : 'E-mail a heslo'],
      ['Kdy', esc(when)],
    ]),
    cardText: `${name} · ${user.email} · ${user.provider} · ${when}`,
    button: { label: 'Otevřít admin panel', href: `${site}/dashboard/admin` },
    reason: 'Chodí ti to, protože jsi admin Ušetři.',
  })
}
