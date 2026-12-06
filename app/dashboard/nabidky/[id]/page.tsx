import type { Metadata } from 'next'
import { hasSocials } from '@/lib/social'
import { CreatedCelebration } from '@/components/dashboard/CreatedCelebration'
import { Suspense } from 'react'
import { ContactButtons } from '@/components/dashboard/ContactButtons'
import { ScamWarning } from '@/components/dashboard/ScamWarning'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, CalendarDays, Crown, Info, Landmark, Lock, Mail, Users } from 'lucide-react'
import { ServiceIcon } from '@/components/illustrations/ServiceIcon'
import { Avatar } from '@/components/dashboard/Sidebar'
import { SeatMeter } from '@/components/dashboard/OfferCard'
import {
  DeleteOfferButton,
  JoinButton,
  LeaveButton,
  RemoveMemberButton,
  ToggleClosedButton,
} from '@/components/dashboard/OfferActions'
import { PaymentCard } from '@/components/dashboard/PaymentCard'
import { ShareInviteButton } from '@/components/invite/ShareInviteButton'
import { MemberPaymentControls } from '@/components/dashboard/PaymentActions'
import { PaymentStatusBadge } from '@/components/dashboard/PaymentStatusBadge'
import { PayoutAccountForm } from '@/components/dashboard/PayoutAccountForm'
import { getMembers, getOffer, getSocials, requireUser } from '@/lib/dashboard'
import { getPaymentView } from '@/lib/payments'
import { formatCzk, formatSince } from '@/lib/format'

export const metadata: Metadata = { title: 'Nabídka — Ušetři' }

export default async function OfferDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { supabase, user } = await requireUser()

  const offer = await getOffer(supabase, user.id, id)
  if (!offer) notFound()

  const [members, payments, ownerSocials] = await Promise.all([
    getMembers(supabase, offer.id),
    getPaymentView(supabase, user.id, offer),
    getSocials(supabase, offer.owner.id),
  ])
  const me = members.find((m) => m.userId === user.id)
  const myName = me && me.name !== 'Anonymní člen' ? me.name : ''
  const free = Math.max(0, offer.seatsTotal - offer.seatsTaken)
  const isOwner = offer.role === 'owner'

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/nabidky"
        className="inline-flex items-center gap-1.5 text-sm text-fg-muted transition-colors hover:text-navy-deep"
      >
        <ArrowLeft className="h-4 w-4" /> Zpět na nabídky
      </Link>

      <section className="relative isolate overflow-hidden rounded-3xl p-6 text-white sm:p-8">
        <div
          className="absolute inset-0 -z-10"
          style={{ background: 'radial-gradient(120% 120% at 80% 0%, #16294f 0%, #0b1730 45%, #050b1a 100%)' }}
        />
        <div className="absolute inset-0 -z-10 grain" />
        <div
          className="glow absolute -right-12 -top-16 -z-10 h-64 w-64 scale-150"
          style={{ ['--glow' as string]: `color-mix(in srgb, ${offer.service.color} 45%, transparent)` }}
        />

        <div className="flex flex-wrap items-start gap-5">
          <ServiceIcon service={offer.service} size="lg" onDark />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-extrabold tracking-[-0.03em]">{offer.service.name}</h1>
              {offer.closed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold">
                  <Lock className="h-3 w-3" /> Nábor uzavřen
                </span>
              )}
            </div>
            <p className="mt-0.5 text-white/60">{offer.service.plan}</p>

            <div className="mt-4 flex flex-wrap items-center gap-5 text-sm text-white/70">
              <span className="flex items-center gap-2">
                <SeatMeter taken={offer.seatsTaken} total={offer.seatsTotal} />
                {offer.seatsTaken} z {offer.seatsTotal} míst
              </span>
              <span className="flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4" /> založeno {formatSince(offer.createdAt)}
              </span>
            </div>
          </div>

          <div className="text-right">
            <p className="font-mono text-4xl font-bold tracking-[-0.05em]">{formatCzk(offer.pricePerSeat)}</p>
            <p className="text-[12px] text-white/55">měsíčně za místo</p>
            <p className="mt-2 inline-block rounded-full bg-brand/20 px-2.5 py-0.5 text-[11px] font-semibold text-brand">
              ušetříš {formatCzk(offer.service.fullPrice - offer.pricePerSeat)}
            </p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-2">
          {offer.role !== null && free > 0 && !offer.closed && (
            <ShareInviteButton
              groupId={offer.id}
              serviceName={offer.service.name}
              pricePerSeat={offer.pricePerSeat}
              fullPrice={offer.service.fullPrice}
            />
          )}
          {offer.role === null && free > 0 && !offer.closed && <JoinButton groupId={offer.id} />}
          {offer.role === 'member' && <LeaveButton groupId={offer.id} />}
          {isOwner && <ToggleClosedButton groupId={offer.id} closed={offer.closed} />}
          {isOwner && <DeleteOfferButton groupId={offer.id} />}
          {offer.role === null && (free === 0 || offer.closed) && (
            <span className="rounded-xl bg-white/10 px-4 py-2.5 text-sm text-white/70">
              {free === 0 ? 'Všechna místa jsou obsazená.' : 'Zakladatel právě nepřijímá nové členy.'}
            </span>
          )}
        </div>
      </section>

      {!isOwner && (
        <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold tracking-tight text-navy-deep">
            Spoj se s {offer.owner.name}
          </h2>
          <p className="mb-4 mt-1 text-sm text-fg-muted">Domluvte se na pozvánce do plánu ještě před platbou.</p>
          <ContactButtons socials={ownerSocials} name={offer.owner.name} />
        </section>
      )}

      {isOwner && (
        <Suspense>
          <CreatedCelebration
            groupId={offer.id}
            serviceName={offer.service.name}
            pricePerSeat={offer.pricePerSeat}
            fullPrice={offer.service.fullPrice}
            freeSeats={free}
            hasContacts={hasSocials(ownerSocials)}
          />
        </Suspense>
      )}

      <ScamWarning variant={isOwner ? 'owner' : 'member'} />

      {isOwner && !payments.account && (
        <section className="rounded-3xl border-2 border-brand/40 bg-card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-navy-deep">
            <Landmark className="h-4 w-4 text-brand" /> Doplň číslo účtu, ať ti členové můžou platit
          </h2>
          <p className="mt-1 text-sm text-fg-muted">
            Členům z něj vygenerujeme QR platbu. Vidí ho každý, kdo se přidá do některé z tvých
            skupin; ostatní ho nevidí.
          </p>
          <div className="mt-4 max-w-md">
            <PayoutAccountForm />
          </div>
        </section>
      )}

      {payments.mine?.periods.map((view) => (
        <PaymentCard
          key={view.period}
          groupId={offer.id}
          serviceName={offer.service.name}
          payerName={myName}
          account={payments.account}
          vs={payments.mine!.vs}
          view={view}
        />
      ))}

      {offer.note && (
        <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-[12px] font-semibold uppercase tracking-widest text-fg-muted">
            Poznámka od zakladatele
          </h2>
          <p className="mt-2 whitespace-pre-line text-[15px] text-navy-deep">{offer.note}</p>
        </section>
      )}

      <section className="rounded-3xl border border-border bg-card p-5 sm:p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-navy-deep">
          <Users className="h-4 w-4 text-brand" /> Členové skupiny
          <span className="font-sans text-sm font-medium text-fg-muted">
            {offer.seatsTaken} z {offer.seatsTotal}
          </span>
        </h2>

        <ul className="mt-4 divide-y divide-border">
          {members.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-3 py-3">
              <Link href={`/dashboard/uzivatel/${member.userId}`} aria-label={`Profil: ${member.name}`}>
                <Avatar name={member.name} src={member.avatar} className="h-9 w-9" />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 truncate text-sm font-medium text-navy-deep">
                  <Link
                    href={`/dashboard/uzivatel/${member.userId}`}
                    className="underline-offset-2 hover:underline"
                  >
                    {member.name}
                  </Link>
                  {member.userId === user.id && <span className="text-[11px] text-fg-muted">(ty)</span>}
                  {member.role === 'owner' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-navy-deep px-2 py-0.5 text-[10px] font-semibold text-white">
                      <Crown className="h-3 w-3" /> zakladatel
                    </span>
                  )}
                </p>
                <p className="text-[11px] text-fg-muted">přidal se {formatSince(member.joinedAt)}</p>
                {member.email && (
                  <a
                    href={`mailto:${member.email}?subject=${encodeURIComponent(`Ušetři · ${offer.service.name}`)}`}
                    className="mt-1 inline-flex max-w-full items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-[12px] font-medium text-navy-deep transition-colors hover:bg-brand/20"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0 text-brand" />
                    <span className="truncate">{member.email}</span>
                  </a>
                )}
              </div>
              {isOwner && member.role === 'member' && (
                <RemoveMemberButton groupId={offer.id} userId={member.userId} name={member.name} />
              )}
              {isOwner && member.role === 'member' && payments.members.get(member.userId) && (
                <div className="flex basis-full flex-wrap items-center justify-start gap-1.5 pl-12 sm:basis-auto sm:justify-end sm:pl-0">
                  <PaymentStatusBadge status={payments.members.get(member.userId)!.status} />
                  <MemberPaymentControls
                    groupId={offer.id}
                    userId={member.userId}
                    view={payments.members.get(member.userId)!}
                  />
                </div>
              )}
            </li>
          ))}

          {Array.from({ length: free }).map((_, i) => (
            <li key={`free-${i}`} className="flex items-center gap-3 py-3">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-dashed border-border text-fg-muted">
                +
              </span>
              <p className="text-sm text-fg-muted">Volné místo</p>
            </li>
          ))}
        </ul>
      </section>

      <p className="flex items-start gap-2 rounded-2xl bg-muted px-4 py-3 text-[13px] text-fg-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0" />
        Peníze posíláš napřímo zakladateli skupiny. Ušetři je nedrží — jen hlídá, co je zaplacené.
      </p>
    </div>
  )
}
