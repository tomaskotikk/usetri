import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'

/** The intermediary disclaimer, shown wherever money is about to change hands. */
export function ScamWarning({ variant = 'member' }: { variant?: 'member' | 'owner' }) {
  return (
    <div className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13.5px] leading-relaxed text-amber-950">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
      <p>
        {variant === 'owner' ? (
          <>
            <strong>Ušetři je jen prostředník.</strong> Členové ti platí přímo na tvůj účet, my peníze
            nepřijímáme. Nabízej jen místa, ke kterým můžeš opravdu dát přístup, a dodržuj podmínky
            poskytovatele.
          </>
        ) : (
          <>
            <strong>Ušetři je jen prostředník a za nic neručí.</strong> Platíš přímo organizátorovi, peníze
            ti nemůžeme vrátit. Zaplať až po tom, co ti přístup funguje, a nikdy neposílej heslo.
          </>
        )}{' '}
        <Link href="/bezpecnost" className="font-semibold underline underline-offset-2">
          Jak se chránit
        </Link>
      </p>
    </div>
  )
}
