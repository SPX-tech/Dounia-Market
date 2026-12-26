import Link from 'next/link'
import { Button } from '@/components/ui/button'

export interface LegalSection {
  title: string
  body: string[]
}

const SUPPORT_EMAIL = 'support@douniamarket.com'

export function LegalPage({
  title,
  updated,
  intro,
  action,
  sections,
}: {
  title: string
  updated: string
  intro?: string
  action?: { href: string; label: string }
  sections: LegalSection[]
}) {
  return (
    <div className="container-page py-10 md:py-14">
      <article className="mx-auto max-w-[68ch]">
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm text-muted-foreground">Mis à jour le {updated}</p>
        {intro && <p className="mt-6 text-lg leading-relaxed">{intro}</p>}
        {action && (
          <Button asChild className="mt-6">
            <Link href={action.href}>{action.label}</Link>
          </Button>
        )}

        {sections.map((s) => (
          <section key={s.title} className="mt-9">
            <h2 className="font-display text-lg font-semibold">{s.title}</h2>
            {s.body.map((p) => (
              <p key={p} className="mt-2.5 text-base leading-relaxed text-foreground/90">
                {p}
              </p>
            ))}
          </section>
        ))}

        <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
          Une question ? Écrivez à{' '}
          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="font-medium text-foreground underline underline-offset-4"
          >
            {SUPPORT_EMAIL}
          </a>{' '}
          ou passez par la{' '}
          <Link
            href="/contact"
            className="font-medium text-foreground underline underline-offset-4"
          >
            page Contact
          </Link>
          .
        </p>
      </article>
    </div>
  )
}
