'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { AtSign, X } from 'lucide-react'
import { Mascot } from '@/components/illustrations/Mascot'
import { ShareInviteButton } from '@/components/invite/ShareInviteButton'
import { formatCzk } from '@/lib/format'

/**
 * The moment right after an offer goes live — a proper "done" screen with the
 * next two things worth doing (share the link, add contacts), not a corner toast.
 * Opened by `?nova=1`, which the create action appends to its redirect.
 */
export function CreatedCelebration({
  groupId,
  serviceName,
  pricePerSeat,
  fullPrice,
  freeSeats,
  hasContacts,
}: {
  groupId: string
  serviceName: string
  pricePerSeat: number
  fullPrice: number
  freeSeats: number
  hasContacts: boolean
}) {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [closed, setClosed] = useState(false)
  const open = params.get('nova') === '1' && !closed

  // Drop the flag from the URL so a refresh or a shared link doesn't replay it.
  useEffect(() => {
    if (params.get('nova') === '1') router.replace(pathname, { scroll: false })
  }, [params, pathname, router])

  if (!open) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="created-title"
      className="fixed inset-0 z-[100] grid place-items-end bg-navy-deep/60 backdrop-blur-sm sm:place-items-center sm:p-4"
      onClick={() => setClosed(true)}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-t-3xl bg-white p-6 text-center shadow-2xl sm:rounded-3xl sm:p-8"
      >
        <div
          className="absolute inset-x-0 top-0 -z-0 h-40"
          style={{ background: 'radial-gradient(70% 100% at 50% 0%, rgba(0,217,154,0.22) 0%, rgba(0,217,154,0) 100%)' }}
        />
        <button
          type="button"
          onClick={() => setClosed(true)}
          className="absolute right-4 top-4 z-10 rounded-lg p-1.5 text-fg-muted hover:bg-secondary"
          aria-label="Zavřít"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative flex justify-center">
          <Mascot size={120} mood="cheer" holds="coin" />
        </div>

        <h2 id="created-title" className="relative mt-2 font-display text-[28px] font-extrabold tracking-[-0.03em] text-navy-deep">
          Nabídka je venku!
        </h2>
        <p className="relative mt-2 text-[15px] leading-relaxed text-fg-muted">
          {serviceName} teď uvidí všichni v sekci Objevit. Až obsadíš {freeSeats}{' '}
          {freeSeats === 1 ? 'místo' : freeSeats < 5 ? 'místa' : 'míst'}, vybereš{' '}
          <strong className="text-navy-deep">{formatCzk(pricePerSeat * freeSeats)}</strong> měsíčně.
        </p>

        <div className="relative mt-6 space-y-2.5 text-left">
          <div className="flex items-center gap-3 rounded-2xl border border-border p-3.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-brand-foreground">
              1
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-navy-deep">Pošli odkaz kamarádům</p>
              <p className="text-[12.5px] text-fg-muted">Nejrychlejší cesta, jak místa zaplnit.</p>
            </div>
            <ShareInviteButton
              groupId={groupId}
              serviceName={serviceName}
              pricePerSeat={pricePerSeat}
              fullPrice={fullPrice}
            />
          </div>

          {!hasContacts && (
            <Link
              href="/dashboard/ucet"
              className="flex items-center gap-3 rounded-2xl border border-border p-3.5 transition-colors hover:border-navy-deep/25"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-navy-deep">
                <AtSign className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-navy-deep">Přidej Instagram nebo e-mail</p>
                <p className="text-[12.5px] text-fg-muted">Ať se ti zájemci můžou ozvat.</p>
              </div>
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => setClosed(true)}
          className="relative mt-6 h-12 w-full rounded-xl bg-navy-deep text-sm font-semibold text-white hover:bg-navy"
        >
          Hotovo
        </button>
      </motion.div>
    </div>
  )
}
