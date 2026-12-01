import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Activity, CreditCard, Layers, Sparkles, UserPlus, Users } from 'lucide-react'
import { Avatar } from '@/components/dashboard/Sidebar'
import { PageHeader, SectionHeading } from '@/components/dashboard/PageHeader'
import { requireUser } from '@/lib/dashboard'
import { getAdminStats, getAdminUsers, isAdmin } from '@/lib/admin'
import { formatCzk, formatSince } from '@/lib/format'

export const metadata: Metadata = { title: 'Admin — Ušetři' }
// Always fresh numbers, never a cached render.
export const dynamic = 'force-dynamic'

const nf = (n: number) => n.toLocaleString('cs-CZ')

function Tile({
  icon: Icon,
  label,
  value,
  hint,
  accent = false,
}: {
  icon: typeof Users
  label: string
  value: string
  hint?: string
  accent?: boolean
}) {
  return (
    <div
      className={`rounded-3xl border p-5 ${
        accent ? 'border-transparent bg-navy-deep text-white' : 'border-border bg-card text-navy-deep'
      }`}
    >
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${accent ? 'text-brand' : 'text-brand'}`} />
        <p className={`text-[11px] font-semibold uppercase tracking-widest ${accent ? 'text-white/55' : 'text-fg-muted'}`}>
          {label}
        </p>
      </div>
      <p className="mt-3 font-mono text-[34px] font-bold leading-none tracking-[-0.04em]">{value}</p>
      {hint && <p className={`mt-2 text-[12.5px] ${accent ? 'text-white/55' : 'text-fg-muted'}`}>{hint}</p>}
    </div>
  )
}

export default async function AdminPage() {
  const { supabase } = await requireUser()
  if (!(await isAdmin(supabase))) notFound()

  const [stats, users] = await Promise.all([getAdminStats(supabase), getAdminUsers(supabase, 100)])
  if (!stats) {
    return (
      <div className="space-y-6">
        <PageHeader eyebrow="Admin" title="Přehled" subtitle="Statistiky se nepodařilo načíst." />
      </div>
    )
  }

  const peak = Math.max(1, ...stats.signups_by_day.map((d) => d.count))
  const occupancy = stats.seats_total ? Math.round((stats.seats_taken / stats.seats_total) * 100) : 0

  return (
    <div className="space-y-10">
      <PageHeader eyebrow="Admin" title="Ušetři v číslech" subtitle="Živá data z databáze. Vidíš jen ty." />

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={Users} label="Uživatelé" value={nf(stats.users_total)} hint={`+${nf(stats.users_today)} dnes`} accent />
        <Tile icon={UserPlus} label="Noví za 7 dní" value={nf(stats.users_7d)} hint={`${nf(stats.users_30d)} za 30 dní`} />
        <Tile icon={Activity} label="Aktivní 7 dní" value={nf(stats.active_7d)} hint="přihlásili se" />
        <Tile
          icon={Sparkles}
          label="Přes Google"
          value={nf(stats.google_users)}
          hint={`${stats.users_total ? Math.round((stats.google_users / stats.users_total) * 100) : 0} % registrací`}
        />
        <Tile icon={Layers} label="Nabídky" value={nf(stats.groups_total)} hint={`${nf(stats.groups_open)} s volným místem`} />
        <Tile icon={Users} label="Obsazenost" value={`${occupancy} %`} hint={`${nf(stats.seats_taken)} z ${nf(stats.seats_total)} míst`} />
        <Tile
          icon={CreditCard}
          label="Potvrzené platby"
          value={nf(stats.payments_confirmed)}
          hint={`${formatCzk(stats.payments_volume)} · ${nf(stats.payments_reported)} čeká`}
        />
        <Tile icon={Users} label="S kontakty" value={nf(stats.with_contacts)} hint="IG / FB / e-mail" />
      </section>

      <section className="rounded-3xl border border-border bg-card p-6">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-lg font-bold tracking-tight text-navy-deep">Registrace za 30 dní</h2>
          <p className="font-mono text-sm text-fg-muted">{nf(stats.users_30d)} celkem</p>
        </div>
        <div className="mt-6 flex h-40 items-end gap-[3px]" role="img" aria-label="Počet registrací po dnech">
          {stats.signups_by_day.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 items-end">
              <div
                className={`w-full rounded-t-[4px] ${d.count ? 'bg-brand' : 'bg-border'}`}
                style={{ height: `${Math.max(3, (d.count / peak) * 100)}%` }}
              />
              <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-navy-deep px-2 py-1 text-[11px] text-white group-hover:block">
                {new Date(d.day).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'numeric' })}: {d.count}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-fg-muted">
          <span>před 30 dny</span>
          <span>dnes</span>
        </div>
      </section>

      {stats.top_services.length > 0 && (
        <section>
          <SectionHeading title="Nejčastější služby" count={stats.top_services.length} />
          <div className="grid gap-2 sm:grid-cols-2">
            {stats.top_services.map((s) => (
              <div key={s.slug} className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-navy-deep">{s.name}</p>
                  <p className="truncate text-[12px] text-fg-muted">{s.plan}</p>
                </div>
                <p className="font-mono text-lg font-bold text-navy-deep">{s.groups}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionHeading title="Uživatelé" count={stats.users_total} />
        <div className="overflow-hidden rounded-3xl border border-border bg-card">
          {users.map((u, i) => (
            <div key={u.id} className={`flex items-center gap-3 px-4 py-3 ${i ? 'border-t border-border' : ''}`}>
              <Avatar name={u.full_name || u.email} src={null} className="h-9 w-9" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-navy-deep">{u.full_name || 'Bez jména'}</p>
                <p className="truncate text-[12px] text-fg-muted">{u.email}</p>
              </div>
              <div className="hidden shrink-0 text-right text-[12px] text-fg-muted sm:block">
                <p>
                  {u.groups_owned} nabízí · {u.groups_joined} členem
                </p>
                <p>{u.provider === 'google' ? 'Google' : 'E-mail'}</p>
              </div>
              <div className="w-24 shrink-0 text-right text-[12px] text-fg-muted">
                <p className="text-navy-deep">{formatSince(u.created_at)}</p>
                <p>{u.last_sign_in_at ? `aktivní ${formatSince(u.last_sign_in_at)}` : 'nepřihlášen'}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
