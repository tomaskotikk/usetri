'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { AlertTriangle, ArrowLeft, ArrowRight, AtSign, Check, Handshake, PlusCircle, QrCode, Search, X } from 'lucide-react'
import { Mascot } from '@/components/illustrations/Mascot'
import { SocialLinksForm } from './SocialLinksForm'
import type { Socials } from '@/lib/social'
import { markTutorialDone } from '@/app/dashboard/actions'

const STORAGE_KEY = 'usetri-tutorial-done'
/** Fire this event anywhere to reopen the guide. */
export const OPEN_TUTORIAL_EVENT = 'usetri:tutorial'

const noop = () => () => {}
function readDone() {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

type Step = {
  icon: typeof Handshake
  title: string
  body: React.ReactNode
  warn?: boolean
  /** Renders the live contacts form instead of static text. */
  contacts?: boolean
}

const steps: Step[] = [
  {
    icon: Handshake,
    title: 'Vítej v Ušetři',
    body: (
      <>
        <p>
          Ušetři pomáhá lidem najít se a rozdělit si cenu oficiálního rodinného plánu (Spotify, Netflix,
          YouTube…).
        </p>
        <p>
          <strong>Jsme jen prostředník.</strong> Neprodáváme předplatné, nespravujeme účty a peníze
          nepřijímáme ani nepřeposíláme. Platíte si napřímo mezi sebou.
        </p>
      </>
    ),
  },
  {
    icon: PlusCircle,
    title: 'Jak nabídnout místo',
    body: (
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>
          Klikni na <strong>Nabídnout</strong> v menu.
        </li>
        <li>Vyber službu, kterou už platíš (musíš být správce rodinného plánu).</li>
        <li>Zadej počet volných míst a cenu za místo — návrh dopočítáme.</li>
        <li>
          Vyplň číslo svého účtu, aby ti členové mohli platit <strong>QR kódem</strong>.
        </li>
        <li>Zveřejni nabídku nebo pošli odkaz kamarádům.</li>
        <li>Až se někdo přidá, pozvi ho do plánu přímo v aplikaci poskytovatele.</li>
      </ol>
    ),
  },
  {
    icon: Search,
    title: 'Jak se přidat ke skupině',
    body: (
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>
          V sekci <strong>Objevit</strong> najdi službu s volným místem.
        </li>
        <li>Přidej se a domluv se s organizátorem.</li>
        <li>Počkej na pozvánku do rodinného plánu a ověř, že funguje.</li>
        <li>Teprve potom zaplať svůj podíl.</li>
      </ol>
    ),
  },
  {
    icon: QrCode,
    title: 'Jak fungují platby',
    body: (
      <>
        <p>
          Platíš <strong>přímo organizátorovi</strong> — QR kódem ze své banky na účet, který zadal. Ušetři
          si z platby nic nebere a peníze vůbec nevidí.
        </p>
        <p>
          V aplikaci platbu nahlásíš a organizátor ji potvrdí. Je to jen přehled pro vás dva, ne doklad
          o zaplacení.
        </p>
      </>
    ),
  },
  {
    icon: AtSign,
    title: 'Propoj Instagram a kontakty',
    contacts: true,
    body: (
      <p>
        Ať se s tebou lidi můžou spojit ještě před platbou. Vlož odkaz na svůj Instagram nebo Facebook,
        přezdívku poznáme sami. Kontakty uvidí ostatní u tvých nabídek a na tvém profilu. Můžeš to
        přeskočit a doplnit později v Účtu.
      </p>
    ),
  },
  {
    icon: AlertTriangle,
    title: 'Důležité: za nic neručíme',
    warn: true,
    body: (
      <>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Uživatele neověřujeme. Na Ušetři se může objevit i podvodník.</li>
          <li>
            <strong>Peníze ti nemůžeme vrátit</strong> — neprocházejí přes nás.
          </li>
          <li>Neručíme za přístup ke službě, za platby ani za spory mezi uživateli.</li>
          <li>Nikdy nikomu neposílej svoje heslo ani kód z SMS.</li>
          <li>Plať jen lidem, kterým věříš, a začni jedním měsícem.</li>
          <li>
            Podezřelé chování nahlas na <strong>podpora@usetri.app</strong>.
          </li>
        </ul>
        <p className="text-[13px]">
          Celé znění najdeš v{' '}
          <Link href="/podminky" className="underline underline-offset-2">
            podmínkách
          </Link>{' '}
          a na stránce{' '}
          <Link href="/bezpecnost" className="underline underline-offset-2">
            Bezpečnost a platby
          </Link>
          .
        </p>
      </>
    ),
  },
]

export function OnboardingTutorial({ socials, seen }: { socials: Socials; seen: boolean }) {
  // `seen` comes from the account, so a fresh login or another browser doesn't ask again.
  const done = useSyncExternalStore(noop, readDone, () => true) || seen
  const [dismissed, setDismissed] = useState(false)
  const [forced, setForced] = useState(false)
  const [step, setStep] = useState(0)
  const [agreed, setAgreed] = useState(false)
  const open = forced || (!done && !dismissed)

  // Finished before it was remembered on the account: carry that over once.
  useEffect(() => {
    if (!seen && readDone()) void markTutorialDone()
  }, [seen])

  useEffect(() => {
    const reopen = () => {
      setStep(0)
      setForced(true)
    }
    window.addEventListener(OPEN_TUTORIAL_EVENT, reopen)
    return () => window.removeEventListener(OPEN_TUTORIAL_EVENT, reopen)
  }, [])

  if (!open) return null

  const last = step === steps.length - 1
  const current = steps[step]
  const Icon = current.icon

  function finish() {
    try {
      localStorage.setItem(STORAGE_KEY, '1')
    } catch {}
    if (!seen) void markTutorialDone()
    setDismissed(true)
    setForced(false)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-title"
      className="fixed inset-0 z-[100] grid place-items-end sm:place-items-center bg-navy-deep/60 backdrop-blur-sm sm:p-4"
    >
      <div className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
        {/* The warning step can't be skipped: you only get out by acknowledging it. */}
        {!last && (
          <button
            type="button"
            onClick={() => setStep(steps.length - 1)}
            className="absolute right-4 top-4 rounded-lg p-1.5 text-fg-muted hover:bg-secondary"
            aria-label="Přeskočit na konec"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        <div className="flex items-center gap-3">
          {step === 0 ? (
            <Mascot size={64} mood="wave" />
          ) : (
            <span
              className={`grid h-12 w-12 place-items-center rounded-2xl ${
                current.warn ? 'bg-amber-100 text-amber-700' : 'bg-brand/15 text-navy-deep'
              }`}
            >
              <Icon className="h-6 w-6" />
            </span>
          )}
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-fg-muted">
            Návod {step + 1}/{steps.length}
          </p>
        </div>

        <h2 id="tutorial-title" className="mt-4 font-display text-2xl font-extrabold tracking-tight text-navy-deep">
          {current.title}
        </h2>

        <div
          className={`mt-4 space-y-3 text-[15px] leading-relaxed ${
            current.warn ? 'rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950' : 'text-fg-muted'
          }`}
        >
          {current.body}
        </div>

        {current.contacts && (
          <div className="mt-5">
            <SocialLinksForm current={socials} />
          </div>
        )}

        {last && (
          <label className="mt-5 flex cursor-pointer items-start gap-3 text-sm text-navy-deep">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[var(--brand)]"
            />
            Rozumím, že Ušetři je jen prostředník, platby probíhají přímo mezi uživateli a provozovatel za
            ně ani za jednání ostatních uživatelů neručí.
          </label>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <div className="flex gap-1.5">
            {steps.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-brand' : 'w-1.5 bg-border'}`}
              />
            ))}
          </div>

          <div className="flex gap-2">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex h-11 items-center gap-1 rounded-xl border border-border px-4 text-sm font-medium text-navy-deep hover:bg-secondary"
              >
                <ArrowLeft className="h-4 w-4" />
                Zpět
              </button>
            )}
            {last ? (
              <button
                type="button"
                onClick={finish}
                disabled={!agreed}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-foreground hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Check className="h-4 w-4" />
                Rozumím
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="inline-flex h-11 items-center gap-1 rounded-xl bg-brand px-5 text-sm font-semibold text-brand-foreground hover:bg-brand-soft"
              >
                Další
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Small link that reopens the guide. */
export function TutorialLink({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_TUTORIAL_EVENT))}
      className={className}
    >
      Návod a upozornění
    </button>
  )
}
