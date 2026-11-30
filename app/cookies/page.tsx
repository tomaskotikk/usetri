import type { Metadata } from 'next'
import { Callout, LegalShell, LI, P, Section, UL } from '@/components/legal/LegalShell'
import { OPERATOR } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Zásady cookies',
  description: 'Jaké cookies a úložiště prohlížeče Ušetři používá a proč.',
}

const COOKIES = [
  {
    name: 'sb-…-auth-token',
    purpose: 'Drží tvoje přihlášení (Supabase). Může být rozdělená do více částí (.0, .1).',
    kind: 'Nezbytná',
    expiry: 'Do odhlášení, nejdéle cca 1 rok',
  },
  {
    name: 'sb-…-auth-token-code-verifier',
    purpose: 'Bezpečnostní krok při přihlášení přes Google nebo odkazem z e-mailu.',
    kind: 'Nezbytná',
    expiry: 'Minuty, smaže se po přihlášení',
  },
]

const STORAGE = [
  {
    name: 'usetri-cookie-notice',
    purpose: 'Pamatuje si, že jsi zavřel lištu o cookies.',
  },
  {
    name: 'usetri-tutorial-done',
    purpose: 'Pamatuje si, že jsi prošel úvodní návod po přihlášení.',
  },
]

export default function CookiesPage() {
  return (
    <LegalShell
      title="Zásady cookies"
      intro="Ušetři používá jen to, co je nutné, aby web fungoval. Nesledujeme tě, nepoužíváme reklamní ani analytické cookies a nic neprodáváme třetím stranám."
    >
      <Section n={1} title="Co jsou cookies">
        <P>
          Cookies jsou malé textové soubory, které si web ukládá do tvého prohlížeče. Podobně funguje i
          místní úložiště prohlížeče (localStorage). Používáme obojí jen v nezbytném rozsahu.
        </P>
      </Section>

      <Section n={2} title="Cookies, které používáme">
        <Callout>
          Všechny naše cookies jsou <strong>technicky nezbytné</strong>. Podle § 89 odst. 3 zákona
          o elektronických komunikacích k nim proto nepotřebujeme tvůj souhlas — bez nich by nešlo
          přihlášení.
        </Callout>
        <div className="overflow-x-auto rounded-2xl border border-border bg-white">
          <table className="w-full text-left text-[14px]">
            <thead className="bg-navy-deep/5 text-navy-deep">
              <tr>
                <th className="px-4 py-3 font-semibold">Název</th>
                <th className="px-4 py-3 font-semibold">Účel</th>
                <th className="px-4 py-3 font-semibold">Typ</th>
                <th className="px-4 py-3 font-semibold">Platnost</th>
              </tr>
            </thead>
            <tbody>
              {COOKIES.map((c) => (
                <tr key={c.name} className="border-t border-border align-top">
                  <td className="px-4 py-3 font-mono text-[12.5px] text-navy-deep">{c.name}</td>
                  <td className="px-4 py-3 text-fg-muted">{c.purpose}</td>
                  <td className="px-4 py-3 text-fg-muted">{c.kind}</td>
                  <td className="px-4 py-3 text-fg-muted">{c.expiry}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section n={3} title="Místní úložiště prohlížeče">
        <P>Pro drobné pohodlí si v prohlížeči ukládáme:</P>
        <UL>
          {STORAGE.map((s) => (
            <LI key={s.name}>
              <code className="font-mono text-[13px]">{s.name}</code> — {s.purpose}
            </LI>
          ))}
        </UL>
        <P>Tyto údaje neopouštějí tvůj prohlížeč a nikam je neposíláme.</P>
      </Section>

      <Section n={4} title="Co nepoužíváme">
        <UL>
          <LI>Analytické nástroje (Google Analytics apod.)</LI>
          <LI>Reklamní a remarketingové cookies</LI>
          <LI>Sledovací pixely sociálních sítí</LI>
        </UL>
        <P>
          Pokud bychom něco z toho v budoucnu chtěli zavést, nejdřív tě požádáme o souhlas a tuto stránku
          aktualizujeme.
        </P>
      </Section>

      <Section n={5} title="Jak cookies smazat">
        <P>
          Cookies můžeš kdykoliv smazat nebo zablokovat v nastavení svého prohlížeče. Když smažeš
          přihlašovací cookie, budeš odhlášen.
        </P>
      </Section>

      <Section n={6} title="Kontakt">
        <P>
          S dotazy piš na <strong>{OPERATOR.email}</strong>. Víc o zpracování osobních údajů najdeš
          v dokumentu Ochrana osobních údajů.
        </P>
      </Section>
    </LegalShell>
  )
}
