import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, Clock, ShieldCheck, Users } from 'lucide-react'
import { Navbar } from '@/components/Navbar'
import { Footer } from '@/components/Footer'
import { ServiceIcon } from '@/components/illustrations/ServiceIcon'
import { categories, getService, pricePerSeat, savingsPercent, services } from '@/types/service'

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const service = getService(slug)
  if (!service) return { title: 'Služba nenalezena — Ušetři' }
  return {
    title: `${service.name} — sdílené předplatné od ${pricePerSeat(service)} Kč | Ušetři`,
    description: `Rozděl si ${service.name} ${service.plan} s dalšími lidmi a plať jen ${pricePerSeat(service)} Kč měsíčně místo ${service.fullPrice} Kč.`,
  }
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const service = getService(slug)
  if (!service) notFound()

  const category = categories.find((c) => c.id === service.category)
  const perSeat = pricePerSeat(service)
  const related = services.filter((s) => s.category === service.category && s.slug !== service.slug).slice(0, 4)

  return (
    <>
      <Navbar />

      <header className="relative overflow-hidden pt-32 pb-14 px-4 text-white">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background: 'radial-gradient(120% 130% at 78% 0%, #10305c 0%, #071229 50%, #050b1a 100%)',
          }}
        />
        <div className="absolute inset-0 -z-10 bg-grid-dark" />
        <div
          className="glow absolute -right-24 -top-20 h-[420px] w-[420px] scale-150 -z-10 opacity-30"
          style={{ ['--glow' as string]: service.color }}
        />

        <div className="mx-auto max-w-6xl">
          <Link
            href="/predplatna"
            className="inline-flex items-center gap-1.5 text-sm text-white/55 hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
            Zpět na katalog
          </Link>

          <div className="flex flex-col md:flex-row md:items-end gap-8 mt-6">
            <div className="flex items-start gap-5">
              <div className="rounded-3xl bg-white/95 p-3">
                <ServiceIcon service={service} size="lg" />
              </div>
              <div>
                <span className="text-xs uppercase tracking-[0.18em] text-brand font-semibold">
                  {category?.label}
                </span>
                <h1 className="font-display font-extrabold text-[clamp(2.2rem,4.5vw,3.4rem)] leading-[1.05] tracking-tight mt-2">
                  {service.name}
                </h1>
                <p className="text-white/60 mt-1.5">{service.plan}</p>
              </div>
            </div>

            <div className="md:ml-auto flex items-end gap-8">
              <div>
                <p className="text-xs uppercase tracking-widest text-white/45">Tvůj podíl</p>
                <p className="font-mono font-bold text-4xl text-brand tracking-tight mt-1">
                  {perSeat} Kč
                </p>
                <p className="text-xs text-white/45 mt-0.5">měsíčně</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-white/45">Bez sdílení</p>
                <p className="font-mono font-semibold text-2xl text-white/60 line-through decoration-white/30 mt-2">
                  {service.fullPrice} Kč
                </p>
              </div>
              <span className="rounded-full bg-brand/15 text-brand text-sm font-semibold px-3.5 py-1.5 mb-2">
                −{savingsPercent(service)} %
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-14 grid lg:grid-cols-[1.5fr_1fr] gap-10 items-start">
          <section>
            <h2 className="font-display font-extrabold text-2xl md:text-3xl text-navy-deep tracking-tight">
              Volná místa
            </h2>
            <p className="text-fg-muted mt-2 mb-7">
              Skupiny zakládají skuteční uživatelé Ušetři. Aktuální nabídky pro {service.name} uvidíš po
              přihlášení — když žádná zrovna není, založ vlastní a pozvi lidi.
            </p>

            <div className="surface-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1 text-sm text-fg-muted">
                Ušetři jen propojuje lidi. Platíš přímo organizátorovi skupiny, my peníze nepřijímáme ani
                nepřeposíláme.{' '}
                <Link href="/bezpecnost" className="text-navy-deep font-semibold underline underline-offset-4 decoration-brand">
                  Jak se chránit
                </Link>
              </div>
              <Link
                href={`/dashboard/nabidky?q=${encodeURIComponent(service.name)}`}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-brand px-5 font-semibold text-brand-foreground hover:bg-brand-soft shrink-0"
              >
                Zobrazit nabídky
              </Link>
            </div>

            {related.length > 0 && (
              <section className="mt-14">
                <h2 className="font-display font-extrabold text-2xl text-navy-deep tracking-tight mb-6">
                  Podobné služby
                </h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  {related.map((r) => (
                    <Link
                      key={r.slug}
                      href={`/predplatna/${r.slug}`}
                      className="surface-card rounded-2xl p-4 flex items-center gap-3 hover:-translate-y-1 transition-transform"
                    >
                      <ServiceIcon service={r} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-navy-deep truncate">{r.name}</p>
                        <p className="text-xs text-fg-muted truncate">{r.plan}</p>
                      </div>
                      <p className="font-mono font-bold text-navy-deep shrink-0">{pricePerSeat(r)} Kč</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </section>

          <aside className="lg:sticky lg:top-28 space-y-4">
            <div className="surface-card-lg rounded-3xl p-6">
              <p className="text-sm text-fg-muted">Nenašel jsi vhodnou skupinu?</p>
              <p className="font-display font-bold text-xl text-navy-deep mt-1 mb-4">
                Založ vlastní a pozvi lidi
              </p>
              <Link
                href="/dashboard/nova"
                className="flex h-11 w-full items-center justify-center rounded-xl bg-brand font-semibold text-brand-foreground hover:bg-brand-soft"
              >
                Založit skupinu
              </Link>

              <dl className="mt-6 pt-5 border-t border-border space-y-3 text-sm">
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Celá cena plánu</dt>
                  <dd className="font-mono font-semibold text-navy-deep">{service.fullPrice} Kč</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Počet míst</dt>
                  <dd className="font-mono font-semibold text-navy-deep">{service.seats}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Cena za osobu</dt>
                  <dd className="font-mono font-semibold text-brand">{perSeat} Kč</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Ušetříš ročně</dt>
                  <dd className="font-mono font-semibold text-navy-deep">
                    {((service.fullPrice - perSeat) * 12).toLocaleString('cs-CZ')} Kč
                  </dd>
                </div>
              </dl>
            </div>

            <div className="surface-card rounded-3xl p-6 space-y-3 text-sm text-fg-muted">
              <p className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-brand mt-0.5 shrink-0" />
                Oficiální rodinný plán — žádné sdílení hesel po internetu.
              </p>
              <p className="flex items-start gap-2.5">
                <Users className="h-4 w-4 text-brand mt-0.5 shrink-0" />
                Před platbou si ověř organizátora — za ostatní uživatele neručíme.
              </p>
              <p className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-brand mt-0.5 shrink-0" />
                Podmínky odchodu si domlouváš přímo s organizátorem.
              </p>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </>
  )
}
