import Link from 'next/link'
import { ArrowUpRight, ChevronRight, Crown, Lock, TrendingDown } from 'lucide-react'
import { ServiceIcon } from '@/components/illustrations/ServiceIcon'
import { Avatar } from './Sidebar'
import { JoinButton, LeaveButton } from './OfferActions'
import { formatCzk, formatSince } from '@/lib/format'
import type { Offer } from '@/lib/dashboard'

/** Segmented bar: one slot per seat, filled ones in brand mint. */
export function SeatMeter({ taken, total }: { taken: number; total: number }) {
  return (
    <span className="flex items-center gap-1" aria-label={`${taken} z ${total} míst obsazeno`}>
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={`h-1.5 w-5 rounded-full transition-colors ${i < taken ? 'bg-brand' : 'bg-border'}`}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}

/** Overlapping faces of everyone already in the plan. */
function MemberStack({ members, free }: { members: Offer['members']; free: number }) {
  const shown = members.slice(0, 4)
  const hidden = members.length - shown.length

  return (
    <div className="relative z-10 flex items-center">
      <div className="flex -space-x-2">
        {shown.map((m) => (
          <Link
            key={m.id}
            href={`/dashboard/uzivatel/${m.id}`}
            title={m.name}
            aria-label={`Profil: ${m.name}`}
            className="rounded-full ring-2 ring-card transition-transform hover:z-10 hover:-translate-y-0.5"
          >
            <Avatar name={m.name} src={m.avatar} className="h-7 w-7" />
          </Link>
        ))}
        {hidden > 0 && (
          <span className="grid h-7 w-7 place-items-center rounded-full bg-navy-deep text-[10px] font-bold text-white ring-2 ring-card">
            +{hidden}
          </span>
        )}
        {free > 0 &&
          Array.from({ length: Math.min(free, 3) }).map((_, i) => (
            <span
              key={`free-${i}`}
              className="grid h-7 w-7 place-items-center rounded-full border border-dashed border-fg-muted/35 bg-card text-[11px] text-fg-muted ring-2 ring-card"
            >
              +
            </span>
          ))}
      </div>
    </div>
  )
}

/**
 * Phone layout - a 1:1 port of the Expo app's OfferCard: mark, name + plan,
 * price on the right, faces, then a ruled footer with seats, owner and saving.
 */
function MobileOfferCard({ offer }: { offer: Offer }) {
  const free = Math.max(0, offer.seatsTotal - offer.seatsTaken)
  const saving = offer.service.fullPrice - offer.pricePerSeat

  return (
    <Link
      href={`/dashboard/nabidky/${offer.id}`}
      className="relative block overflow-hidden rounded-[24px] border border-border bg-card p-[15px] shadow-[0_6px_14px_rgba(5,11,26,0.06)] transition-transform active:scale-[0.985] lg:hidden"
    >
      <span className="absolute inset-y-0 left-0 w-[3px]" style={{ backgroundColor: offer.service.color }} />

      <div className="flex items-center gap-3">
        <ServiceIcon service={offer.service} size="sm" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-[16.5px] font-bold tracking-[-0.3px] text-navy-deep">{offer.service.name}</p>
            {offer.role === 'owner' && (
              <span className="shrink-0 rounded-full bg-navy-deep px-2 py-0.5 text-[10px] font-semibold text-white">tvoje</span>
            )}
            {offer.role === 'member' && (
              <span className="shrink-0 rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold text-brand-foreground">jsi člen</span>
            )}
            {offer.closed && (
              <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-fg-muted">uzavřeno</span>
            )}
          </div>
          <p className="mt-px truncate text-[12.5px] text-fg-muted">{offer.service.plan}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[17px] font-extrabold tracking-[-0.5px] text-navy-deep">{formatCzk(offer.pricePerSeat)}</p>
          <p className="text-[10.5px] text-fg-muted">měsíčně</p>
        </div>
      </div>

      <div className="mt-3 flex -space-x-2">
        {offer.members.slice(0, 4).map((m) => (
          <Avatar key={m.id} name={m.name} src={m.avatar} className="h-[26px] w-[26px] ring-2 ring-white" />
        ))}
        {Array.from({ length: Math.min(free, 3) }).map((_, i) => (
          <span
            key={i}
            className="grid h-[26px] w-[26px] place-items-center rounded-full border border-dashed border-fg-muted/35 bg-card text-[11px] text-fg-muted ring-2 ring-white"
          >
            +
          </span>
        ))}
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2.5 border-t border-border pt-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="flex items-center gap-[3px]">
            {Array.from({ length: offer.seatsTotal }).map((_, i) => (
              <span key={i} className={`h-1.5 w-3 rounded-full ${i < offer.seatsTaken ? 'bg-brand' : 'bg-border'}`} />
            ))}
          </span>
          <span className="truncate text-[12px] text-fg-muted">
            {free === 0 ? 'plno' : `volná ${free}`} · {offer.owner.name}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {saving > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand/15 px-2 py-[3px] text-[11px] font-bold text-brand-foreground">
              <TrendingDown className="h-[11px] w-[11px]" />−{formatCzk(saving)}
            </span>
          )}
          <ChevronRight className="h-[17px] w-[17px] text-[#b6bfcd]" />
        </div>
      </div>
    </Link>
  )
}

export function OfferCard({ offer }: { offer: Offer }) {
  return (
    <>
      <MobileOfferCard offer={offer} />
      <DesktopOfferCard offer={offer} />
    </>
  )
}

function DesktopOfferCard({ offer }: { offer: Offer }) {
  const free = Math.max(0, offer.seatsTotal - offer.seatsTaken)
  const full = free === 0
  const saving = offer.service.fullPrice - offer.pricePerSeat
  const dimmed = offer.closed || full

  return (
    <article
      className={`group relative isolate hidden overflow-hidden rounded-3xl border border-border bg-card p-6 transition-colors hover:border-navy-deep/20 lg:block ${
        dimmed ? 'opacity-90' : ''
      }`}
    >
      {/* a breath of the service's own colour, so a wall of cards isn't uniform */}
      <div
        className="glow absolute -right-16 -top-20 -z-10 h-48 w-48 scale-150 opacity-[0.07] transition-opacity duration-300 group-hover:opacity-[0.13]"
        style={{ ['--glow' as string]: offer.service.color }}
      />

      <div className="flex items-start gap-4">
        <ServiceIcon service={offer.service} size="md" />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <Link
              href={`/dashboard/nabidky/${offer.id}`}
              className="font-display text-lg font-bold tracking-[-0.02em] text-navy-deep decoration-brand decoration-2 underline-offset-4 after:absolute after:inset-0 after:rounded-3xl hover:underline"
            >
              {offer.service.name}
            </Link>
            {offer.role === 'owner' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-navy-deep px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                <Crown className="h-3 w-3" /> tvoje
              </span>
            )}
            {offer.role === 'member' && (
              <span className="rounded-full bg-brand/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-foreground">
                jsi člen
              </span>
            )}
            {offer.closed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-fg-muted">
                <Lock className="h-3 w-3" /> uzavřeno
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-sm text-fg-muted">{offer.service.plan}</p>
        </div>

        <div className="shrink-0 text-right">
          <p className="font-mono text-2xl font-bold leading-none tracking-[-0.04em] text-navy-deep">
            {formatCzk(offer.pricePerSeat)}
          </p>
          <p className="mt-1 text-[11px] text-fg-muted">/ měsíc za místo</p>
          <span className="mt-2 inline-block rounded-full bg-brand/12 px-2 py-0.5 text-[11px] font-semibold text-brand-foreground">
            ušetříš {formatCzk(saving)}
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <MemberStack members={offer.members} free={free} />
          <div className="mt-2.5 flex items-center gap-2.5">
            <SeatMeter taken={offer.seatsTaken} total={offer.seatsTotal} />
            <span className="text-[12px] font-medium text-fg-muted">
              {full ? 'obsazeno' : `${free} volná místa`}
            </span>
          </div>
          <p className="mt-2 truncate text-[12px] text-fg-muted">
            Zakládá{' '}
            <Link
              href={`/dashboard/uzivatel/${offer.owner.id}`}
              className="relative z-10 font-medium text-navy-deep underline-offset-2 hover:underline"
            >
              {offer.owner.name}
            </Link>{' '}
            · {formatSince(offer.createdAt)}
          </p>
        </div>

        {/* above the card-wide link, so these stay their own click targets */}
        <div className="relative z-10 shrink-0">
          {offer.role === null && !full && !offer.closed && <JoinButton groupId={offer.id} />}
          {offer.role === 'member' && <LeaveButton groupId={offer.id} />}
          {offer.role === 'owner' && (
            <Link
              href={`/dashboard/nabidky/${offer.id}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-card px-4 text-sm font-medium text-navy-deep transition-colors hover:border-navy-deep/25 hover:bg-muted"
            >
              Spravovat <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
          {offer.role === null && dimmed && (
            <span className="text-[13px] font-medium text-fg-muted">
              {full ? 'Obsazeno' : 'Nábor uzavřen'}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
