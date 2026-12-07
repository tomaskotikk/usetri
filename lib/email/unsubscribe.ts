import { createHmac, timingSafeEqual } from 'node:crypto'
import { siteUrl } from './layout'

/**
 * Unsubscribe links carry the user id and an HMAC of it, so nobody can switch
 * off someone else's e-mails by guessing ids, and no login is needed to opt out.
 */
function sign(userId: string) {
  const secret = process.env.NOTIFY_SECRET ?? ''
  return createHmac('sha256', secret).update(`unsubscribe:${userId}`).digest('base64url').slice(0, 32)
}

export function unsubscribeUrl(userId: string, origin?: string | null) {
  return `${siteUrl(origin)}/api/odhlasit?u=${encodeURIComponent(userId)}&t=${sign(userId)}`
}

export function verifyUnsubscribe(userId: string, token: string) {
  if (!process.env.NOTIFY_SECRET || !userId || !token) return false
  const a = Buffer.from(sign(userId))
  const b = Buffer.from(token)
  return a.length === b.length && timingSafeEqual(a, b)
}
