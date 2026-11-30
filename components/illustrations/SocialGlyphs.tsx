/** Social marks, drawn rather than imported so they inherit colour and stroke weight. */
export function InstagramGlyph({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.6" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="12" cy="12" r="4.3" stroke="currentColor" strokeWidth="1.9" />
      <circle cx="17.5" cy="6.6" r="1.3" fill="currentColor" />
    </svg>
  )
}

export function FacebookGlyph({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9.4" stroke="currentColor" strokeWidth="1.9" />
      <path
        d="M13.3 21.3v-7.1h2.3l.4-2.7h-2.7V9.8c0-.8.3-1.3 1.4-1.3h1.4V6.1a17 17 0 0 0-2-.1c-2 0-3.4 1.2-3.4 3.4v2.1H8.4v2.7h2.3v7.1"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  )
}
