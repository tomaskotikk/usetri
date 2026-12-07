/**
 * Mirrors the Supabase schema. Regenerate after a migration with
 * `supabase gen types typescript --project-id eveezgloymxzpveltkyq`.
 */
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          avatar_url: string | null
          created_at: string
          instagram: string | null
          facebook: string | null
          contact_email: string | null
          notify_offers: boolean
        }
        Insert: { id: string; full_name?: string | null; avatar_url?: string | null }
        Update: {
          full_name?: string | null
          avatar_url?: string | null
          instagram?: string | null
          facebook?: string | null
          contact_email?: string | null
          notify_offers?: boolean
        }
        Relationships: []
      }
      admins: {
        Row: { user_id: string; created_at: string }
        Insert: { user_id: string }
        Update: { user_id?: string }
        Relationships: []
      }
      services: {
        Row: {
          slug: string
          name: string
          plan: string
          category: string
          color: string
          full_price: number
          seats: number
          glyph: string | null
        }
        Insert: never
        Update: never
        Relationships: []
      }
      groups: {
        Row: {
          id: string
          service_slug: string
          owner_id: string
          seats_total: number
          seats_taken: number
          price_per_seat: number
          note: string | null
          closed: boolean
          created_at: string
        }
        Insert: {
          service_slug: string
          owner_id: string
          seats_total: number
          price_per_seat: number
          note?: string | null
        }
        Update: { seats_total?: number; price_per_seat?: number; note?: string | null; closed?: boolean }
        Relationships: []
      }
      group_members: {
        Row: {
          id: string
          group_id: string
          user_id: string
          role: string
          joined_at: string
          /** Set by the database on insert; clients cannot choose it. */
          billing_start: string
          /** Variable symbol for QR payments. Set by the database on insert. */
          payment_ref: number
        }
        Insert: { group_id: string; user_id: string; role?: string }
        Update: never
        Relationships: []
      }
      payout_accounts: {
        Row: { user_id: string; iban: string; account_display: string; updated_at: string }
        Insert: { user_id: string; iban: string; account_display: string; updated_at?: string }
        Update: { iban?: string; account_display?: string; updated_at?: string }
        Relationships: []
      }
      payments: {
        Row: {
          id: string
          group_id: string
          user_id: string
          period_start: string
          amount: number
          status: 'reported' | 'confirmed'
          reported_at: string | null
          confirmed_at: string | null
          created_at: string
        }
        /** amount and timestamps are set by the database. */
        Insert: { group_id: string; user_id: string; period_start: string; status: 'reported' | 'confirmed' }
        Update: { status?: 'confirmed' }
        Relationships: []
      }
    }
    Views: Record<never, never>
    Functions: {
      is_admin: { Args: Record<string, never>; Returns: boolean }
      group_member_emails: { Args: { p_group: string }; Returns: { user_id: string; email: string }[] }
      admin_stats: { Args: Record<string, never>; Returns: unknown }
      admin_recent_users: { Args: { p_limit?: number }; Returns: unknown }
      get_invite: {
        Args: { p_group: string }
        Returns: {
          id: string
          service_slug: string
          service_name: string
          service_plan: string
          service_color: string
          full_price: number
          price_per_seat: number
          seats_total: number
          seats_taken: number
          closed: boolean
          owner_first_name: string | null
          owner_avatar_url: string | null
        }[]
      }
    }
    Enums: Record<never, never>
    CompositeTypes: Record<never, never>
  }
}

export type ProfileRow = Database['public']['Tables']['profiles']['Row']
export type ServiceRow = Database['public']['Tables']['services']['Row']
export type GroupRow = Database['public']['Tables']['groups']['Row']
export type MemberRow = Database['public']['Tables']['group_members']['Row']
export type PayoutAccountRow = Database['public']['Tables']['payout_accounts']['Row']
export type PaymentRow = Database['public']['Tables']['payments']['Row']
