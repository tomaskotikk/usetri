'use client'
import { useActionState, useEffect, useState } from 'react'
import { Loader2, Mail } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { FacebookGlyph, InstagramGlyph } from '@/components/illustrations/SocialGlyphs'
import { updateSocials, type ActionState } from '@/app/dashboard/actions'
import { facebookLabel, parseEmail, parseFacebook, parseInstagram, type Socials } from '@/lib/social'

/** Paste a link, see the handle we understood from it — before saving. */
function SocialField({
  name,
  label,
  placeholder,
  icon,
  initial,
  parse,
  show,
}: {
  name: string
  label: string
  placeholder: string
  icon: React.ReactNode
  initial: string
  parse: (raw: string) => string | null
  show: (handle: string) => string
}) {
  const [value, setValue] = useState(initial)
  const parsed = value.trim() ? parse(value) : null

  return (
    <label className="block">
      <span className="text-[13px] font-semibold text-navy-deep">{label}</span>
      <span className="mt-1.5 flex h-12 items-center gap-2.5 rounded-xl border border-border bg-white px-3.5 focus-within:border-navy-deep/40">
        <span className="text-fg-muted">{icon}</span>
        <input
          name={name}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-[15px] text-navy-deep outline-none placeholder:text-fg-muted/60"
        />
      </span>
      {value.trim() && (
        <span className={`mt-1 block text-[12px] ${parsed ? 'text-brand-foreground' : 'text-destructive'}`}>
          {parsed ? `✓ ${show(parsed)}` : 'Tohle nepoznáme — zkontroluj odkaz.'}
        </span>
      )}
    </label>
  )
}

export function SocialLinksForm({ current }: { current: Socials }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(updateSocials, null)

  useEffect(() => {
    if (state?.ok) toast.success('Kontakty jsou uložené.')
  }, [state])

  return (
    <form action={action} className="space-y-4">
      <SocialField
        name="instagram"
        label="Instagram"
        placeholder="Odkaz na profil nebo @přezdívka"
        icon={<InstagramGlyph className="h-[18px] w-[18px]" />}
        initial={current.instagram ? `@${current.instagram}` : ''}
        parse={parseInstagram}
        show={(h) => `@${h}`}
      />
      <SocialField
        name="facebook"
        label="Facebook"
        placeholder="Odkaz na tvůj profil"
        icon={<FacebookGlyph className="h-[18px] w-[18px]" />}
        initial={current.facebook ? (current.facebook.startsWith('id:') ? `facebook.com/profile.php?id=${current.facebook.slice(3)}` : `facebook.com/${current.facebook}`) : ''}
        parse={parseFacebook}
        show={facebookLabel}
      />
      <SocialField
        name="email"
        label="Kontaktní e-mail"
        placeholder="kam ti můžou lidi napsat"
        icon={<Mail className="h-[18px] w-[18px]" />}
        initial={current.contactEmail ?? ''}
        parse={parseEmail}
        show={(e) => e}
      />
      <p className="text-[12px] text-fg-muted">
        Kontakty uvidí přihlášení uživatelé u tvého profilu a tvých nabídek. Vyplň jen to, co chceš sdílet.
      </p>
      {state?.error && (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-2.5 text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button
        type="submit"
        disabled={pending}
        className="h-11 gap-2 rounded-xl bg-brand px-5 font-semibold text-brand-foreground hover:bg-brand-soft"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} Uložit kontakty
      </Button>
    </form>
  )
}
