import { Mail } from 'lucide-react'
import { FacebookGlyph, InstagramGlyph } from '@/components/illustrations/SocialGlyphs'
import { facebookLabel, facebookUrl, hasSocials, instagramUrl, type Socials } from '@/lib/social'

/** "Get in touch" row — every contact the person chose to share, one tap each. */
export function ContactButtons({
  socials,
  name,
  tone = 'light',
}: {
  socials: Socials
  name: string
  tone?: 'light' | 'dark'
}) {
  if (!hasSocials(socials)) {
    return (
      <p className={`text-[13px] ${tone === 'dark' ? 'text-white/50' : 'text-fg-muted'}`}>
        {name} zatím nesdílí žádný kontakt.
      </p>
    )
  }

  const chip =
    tone === 'dark'
      ? 'border-white/15 bg-white/[0.08] text-white hover:bg-white/15'
      : 'border-border bg-white text-navy-deep hover:border-navy-deep/25'
  const cls = `inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors ${chip}`

  return (
    <div className="flex flex-wrap gap-2">
      {socials.instagram && (
        <a href={instagramUrl(socials.instagram)} target="_blank" rel="noopener noreferrer" className={cls}>
          <InstagramGlyph className="h-4 w-4" /> @{socials.instagram}
        </a>
      )}
      {socials.facebook && (
        <a href={facebookUrl(socials.facebook)} target="_blank" rel="noopener noreferrer" className={cls}>
          <FacebookGlyph className="h-4 w-4" /> {facebookLabel(socials.facebook)}
        </a>
      )}
      {socials.contactEmail && (
        <a href={`mailto:${socials.contactEmail}`} className={cls}>
          <Mail className="h-4 w-4" /> E-mail
        </a>
      )}
    </div>
  )
}
