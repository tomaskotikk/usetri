'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import { formatAccount, parseCzechAccount, toIban } from '@/lib/czech-account'
import { parseEmail, parseFacebook, parseInstagram } from '@/lib/social'

export type ActionState = { error?: string; ok?: boolean } | null

async function client() {
  const supabase = createClient(await cookies())
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/prihlaseni')
  return { supabase, user }
}

function refresh() {
  revalidatePath('/dashboard', 'layout')
}

export async function createOffer(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await client()

  const serviceSlug = String(formData.get('service') ?? '')
  const seatsTotal = Number(formData.get('seats'))
  const pricePerSeat = Number(formData.get('price'))
  const note = String(formData.get('note') ?? '').trim()

  if (!serviceSlug) return { error: 'Vyber službu, kterou chceš sdílet.' }
  const { data: service } = await supabase.from('services').select('seats, name, plan').eq('slug', serviceSlug).maybeSingle()
  if (!service) return { error: 'Tuhle službu v katalogu nemáme.' }
  if (!Number.isInteger(seatsTotal) || seatsTotal < 2 || seatsTotal > service.seats)
    return { error: `${service.name} ${service.plan} má nejvýš ${service.seats} míst včetně tebe.` }
  if (!Number.isInteger(pricePerSeat) || pricePerSeat < 1 || pricePerSeat > 5000)
    return { error: 'Cena za místo musí být mezi 1 a 5 000 Kč.' }
  if (note.length > 400) return { error: 'Poznámka může mít nejvýš 400 znaků.' }

  const account = parseCzechAccount(String(formData.get('account') ?? ''))
  if (!account) return { error: 'Tohle číslo účtu nevypadá správně. Zkontroluj ho prosím.' }

  const { error: accountError } = await supabase.from('payout_accounts').upsert({
    user_id: user.id,
    iban: toIban(account),
    account_display: formatAccount(account),
    updated_at: new Date().toISOString(),
  })
  if (accountError) return { error: 'Číslo účtu se nepodařilo uložit. Zkus to prosím znovu.' }

  const { data, error } = await supabase
    .from('groups')
    .insert({
      service_slug: serviceSlug,
      owner_id: user.id,
      seats_total: seatsTotal,
      price_per_seat: pricePerSeat,
      note: note || null,
    })
    .select('id')
    .single()

  if (error || !data) return { error: 'Nabídku se nepodařilo založit. Zkus to prosím znovu.' }

  refresh()
  redirect(`/dashboard/nabidky/${data.id}?nova=1`)
}

export async function joinOffer(groupId: string): Promise<ActionState> {
  const { supabase, user } = await client()
  const { error } = await supabase.from('group_members').insert({ group_id: groupId, user_id: user.id })

  if (error) {
    // The capacity trigger raises these before the row lands.
    if (error.message.includes('plná')) return { error: 'Skupina je mezitím plná.' }
    if (error.message.includes('uzavřená')) return { error: 'Tahle nabídka je uzavřená.' }
    if (error.code === '23505') return { error: 'V téhle skupině už jsi.' }
    return { error: 'Přidání se nepovedlo. Zkus to prosím znovu.' }
  }

  refresh()
  return null
}

export async function leaveOffer(groupId: string): Promise<ActionState> {
  const { supabase, user } = await client()
  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', user.id)
    .eq('role', 'member')

  if (error) return { error: 'Odchod se nepovedl. Zkus to prosím znovu.' }
  refresh()
  return null
}

export async function setOfferClosed(groupId: string, closed: boolean): Promise<ActionState> {
  const { supabase, user } = await client()
  const { error } = await supabase
    .from('groups')
    .update({ closed })
    .eq('id', groupId)
    .eq('owner_id', user.id)

  if (error) return { error: 'Změna se nepovedla. Zkus to prosím znovu.' }
  refresh()
  return null
}

export async function deleteOffer(groupId: string): Promise<ActionState> {
  const { supabase, user } = await client()
  const { error } = await supabase.from('groups').delete().eq('id', groupId).eq('owner_id', user.id)
  if (error) return { error: 'Smazání se nepovedlo. Zkus to prosím znovu.' }

  refresh()
  redirect('/dashboard/moje')
}

/** Owners can free up a seat taken by someone else. */
export async function removeMember(groupId: string, userId: string): Promise<ActionState> {
  const { supabase, user } = await client()
  const { data: group } = await supabase.from('groups').select('owner_id').eq('id', groupId).single()
  if (group?.owner_id !== user.id) return { error: 'Tohle může udělat jen zakladatel skupiny.' }

  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .eq('role', 'member')

  if (error) return { error: 'Odebrání se nepovedlo.' }
  refresh()
  return null
}

/** Same as the app's profile editor: the profile row, and the session's copy for greetings. */
export async function updateProfileName(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await client()
  const name = String(formData.get('name') ?? '').trim()
  if (!name) return { error: 'Jméno nemůže být prázdné.' }
  if (name.length > 80) return { error: 'Jméno může mít nejvýš 80 znaků.' }

  const { error } = await supabase.from('profiles').update({ full_name: name }).eq('id', user.id)
  if (error) return { error: 'Jméno se nepodařilo uložit.' }
  await supabase.auth.updateUser({ data: { full_name: name } })

  refresh()
  return { ok: true }
}

export async function updateSocials(_: ActionState, formData: FormData): Promise<ActionState> {
  const { supabase, user } = await client()
  const raw = (key: string) => String(formData.get(key) ?? '').trim()

  const instagram = raw('instagram') ? parseInstagram(raw('instagram')) : null
  if (raw('instagram') && !instagram) return { error: 'Instagram nepoznáme. Vlož odkaz na profil nebo @přezdívku.' }
  const facebook = raw('facebook') ? parseFacebook(raw('facebook')) : null
  if (raw('facebook') && !facebook) return { error: 'Facebook nepoznáme. Vlož odkaz na svůj profil.' }
  const contactEmail = raw('email') ? parseEmail(raw('email')) : null
  if (raw('email') && !contactEmail) return { error: 'Tenhle e-mail nevypadá správně.' }

  const { error } = await supabase
    .from('profiles')
    .update({ instagram, facebook, contact_email: contactEmail })
    .eq('id', user.id)
  if (error) return { error: 'Kontakty se nepodařilo uložit. Zkus to prosím znovu.' }

  refresh()
  return { ok: true }
}

/**
 * Remembers on the account (not the browser) that the guide was read and the
 * terms acknowledged, so it never pops up again — on any device, after any login.
 */
export async function markTutorialDone(): Promise<ActionState> {
  const { supabase } = await client()
  const { error } = await supabase.auth.updateUser({
    data: { tutorial_done_at: new Date().toISOString() },
  })
  return error ? { error: error.message } : { ok: true }
}
