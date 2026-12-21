'use client'

import { use } from 'react'
import Link from 'next/link'
import { Printer, ArrowLeft, Clock } from '@/components/icons'
import { PageHeader } from '@/components/admin/admin-kit'
import { Button } from '@/components/ui/button'

export default function ShippingLabelPage({
  params,
}: {
  params: Promise<{ reference: string }>
}) {
  const { reference } = use(params)

  return (
    <div className="space-y-6">
      <Link
        href="/admin/logistique/scan"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour au terminal scan
      </Link>

      <PageHeader
        title={`Étiquette ${decodeURIComponent(reference)}`}
        subtitle="Génération d'étiquettes thermiques A6."
      />

      <div className="rounded-2xl border border-dashed border-border bg-card p-8 shadow-soft sm:p-10">
        <div className="mx-auto max-w-lg text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
            <Printer className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-foreground">
            Impression thermique différée en v2
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            La génération d'étiquettes code-barres A6 pour la référence{' '}
            <span className="font-mono font-semibold text-foreground">
              {decodeURIComponent(reference)}
            </span>{' '}
            sera réactivée avec le service logistique Go v2.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            Module logistique planifié
          </div>
          <div className="mt-6 flex justify-center">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/commandes">Aller aux commandes</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
