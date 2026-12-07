import { timingSafeEqual } from 'node:crypto'
import { after } from 'next/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { sendAdminSignup, sendNewOffer } from '@/lib/email/send'

/**
 * Called by the database (pg_net, see the email_notifications migration) when
 * an offer or an account is created. The body only says what happened; who to
 * mail is looked up here with the service role, so no addresses ever travel.
 */
export async function POST(request: Request) {
  const secret = process.env.NOTIFY_SECRET
  const given = request.headers.get('x-notify-secret') ?? ''
  if (!secret || given.length !== secret.length || !timingSafeEqual(Buffer.from(given), Buffer.from(secret))) {
    return new Response('forbidden', { status: 403 })
  }

  const admin = createAdminClient()
  if (!admin) return new Response('service role key missing', { status: 503 })

  const body = (await request.json().catch(() => null)) as { kind?: string; group_id?: string; user_id?: string } | null
  if (body?.kind === 'offer' && body.group_id) {
    const groupId = body.group_id
    // Answer the database right away; the sending happens after the response.
    after(() => notifyOffer(admin, groupId))
    return Response.json({ ok: true })
  }
  if (body?.kind === 'signup' && body.user_id) {
    const userId = body.user_id
    after(() => notifySignup(admin, userId))
    return Response.json({ ok: true })
  }
  return new Response('bad request', { status: 400 })
}

type Admin = NonNullable<ReturnType<typeof createAdminClient>>

/** Every confirmed address in auth.users, id -> e-mail. */
async function allEmails(admin: Admin) {
  const map = new Map<string, string>()
  for (let page = 1; page < 50; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error || !data.users.length) break
    for (const u of data.users) if (u.email) map.set(u.id, u.email)
    if (data.users.length < 1000) break
  }
  return map
}

async function notifyOffer(admin: Admin, groupId: string) {
  const { data: group } = await admin
    .from('groups')
    .select('id, owner_id, seats_total, seats_taken, price_per_seat, note, closed, services(name, plan, color, full_price)')
    .eq('id', groupId)
    .maybeSingle()
  if (!group || group.closed) return

  const service = group.services as unknown as { name: string; plan: string; color: string; full_price: number } | null
  if (!service) return

  const [{ data: owner }, { data: optedIn }, emails] = await Promise.all([
    admin.from('profiles').select('full_name').eq('id', group.owner_id).maybeSingle(),
    admin.from('profiles').select('id').eq('notify_offers', true).neq('id', group.owner_id),
    allEmails(admin),
  ])

  const recipients = (optedIn ?? [])
    .map((p) => ({ id: p.id, email: emails.get(p.id) }))
    .filter((r): r is { id: string; email: string } => !!r.email)
  if (!recipients.length) return

  const sent = await sendNewOffer(
    {
      id: group.id,
      service: service.name,
      plan: service.plan,
      color: service.color,
      price: group.price_per_seat,
      fullPrice: service.full_price,
      free: Math.max(0, group.seats_total - group.seats_taken),
      owner: owner?.full_name?.trim().split(/\s+/)[0] || 'Někdo',
      note: group.note,
    },
    recipients,
  )
  console.info(`[notify] nabídka ${group.id}: odesláno ${sent}/${recipients.length}`)
}

async function notifySignup(admin: Admin, userId: string) {
  const [{ data: created }, { data: admins }, { count }] = await Promise.all([
    admin.auth.admin.getUserById(userId),
    admin.from('admins').select('user_id'),
    admin.from('profiles').select('id', { count: 'exact', head: true }),
  ])
  const user = created?.user
  if (!user?.email || !admins?.length) return

  const meta = user.user_metadata ?? {}
  const details = {
    name: (meta.full_name as string) || (meta.name as string) || null,
    email: user.email,
    provider: (user.app_metadata?.provider as string) ?? 'email',
    createdAt: user.created_at,
    total: count ?? null,
  }

  for (const a of admins) {
    if (a.user_id === userId) continue
    const { data } = await admin.auth.admin.getUserById(a.user_id)
    if (data?.user?.email) await sendAdminSignup(data.user.email, details)
  }
}
