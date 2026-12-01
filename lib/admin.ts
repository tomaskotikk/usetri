import type { requireUser } from './dashboard'

type Supabase = Awaited<ReturnType<typeof requireUser>>['supabase']

export interface AdminStats {
  users_total: number
  users_today: number
  users_7d: number
  users_30d: number
  active_7d: number
  google_users: number
  groups_total: number
  groups_open: number
  seats_total: number
  seats_taken: number
  members_total: number
  payments_reported: number
  payments_confirmed: number
  payments_volume: number
  with_contacts: number
  signups_by_day: { day: string; count: number }[]
  top_services: { slug: string; name: string; plan: string; groups: number }[]
}

export interface AdminUser {
  id: string
  full_name: string | null
  email: string
  provider: string
  created_at: string
  last_sign_in_at: string | null
  groups_owned: number
  groups_joined: number
}

/** False when the RPC is missing (migration not applied) or the viewer isn't an admin. */
export async function isAdmin(supabase: Supabase): Promise<boolean> {
  const { data, error } = await supabase.rpc('is_admin')
  return !error && data === true
}

export async function getAdminStats(supabase: Supabase): Promise<AdminStats | null> {
  const { data, error } = await supabase.rpc('admin_stats')
  return error ? null : (data as AdminStats)
}

export async function getAdminUsers(supabase: Supabase, limit = 50): Promise<AdminUser[]> {
  const { data, error } = await supabase.rpc('admin_recent_users', { p_limit: limit })
  return error ? [] : ((data ?? []) as AdminUser[])
}
