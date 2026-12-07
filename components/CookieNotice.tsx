'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

const KEY = 'usetri-cookie-notice'

const noop = () => () => {}
function readSeen() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/**
 * We only set strictly necessary cookies, so no consent is needed — this bar
 * just tells people so, once.
 */
export function CookieNotice() {
  const seen = useSyncExternalStore(noop, readSeen, () => true)
  const [closed, setClosed] = useState(false)
  // Internal recording pages: the bar would end up inside the exported video.
  const studio = /^\/(reklama|prispevky|banner|logo|usetrilek)(\/|$)/.test(usePathname() ?? '')

  if (seen || closed || studio) return null

  function close() {
    try {
      localStorage.setItem(KEY, '1')
    } catch {}
    setClosed(true)
  }

  return (
    <div className="fixed inset-x-3 bottom-3 z-[90] mx-auto max-w-xl rounded-2xl border border-border bg-white p-4 shadow-2xl sm:bottom-5 lg:bottom-5 max-lg:bottom-24">
      <p className="text-[13.5px] leading-relaxed text-navy-deep">
        Používáme jen <strong>nezbytné cookies</strong> pro přihlášení. Žádnou analytiku ani reklamu.{' '}
        <Link href="/cookies" className="font-semibold underline underline-offset-2 decoration-brand">
          Zásady cookies
        </Link>
      </p>
      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={close}
          className="h-9 rounded-xl bg-navy-deep px-4 text-sm font-semibold text-white hover:bg-navy-deep/90"
        >
          Rozumím
        </button>
      </div>
    </div>
  )
}
