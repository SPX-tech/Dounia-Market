'use client'

import Link from 'next/link'
import { Plane, Clock, ArrowRight } from '@/components/icons'
import { PageHeader } from '@/components/admin/admin-kit'
import { Button } from '@/components/ui/button'

export default function CargoManifestsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Manifestes de fret et vols cargo"
        subtitle="Consolidation aérienne, maritime et dédouanement groupé."
      />

      <div className="rounded-2xl border border-dashed border-border bg-card p-8 shadow-soft sm:p-10">
        <div className="mx-auto max-w-xl text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
            <Plane className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-foreground">
            Manifestes cargo différés en v2
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            La création et l'expédition groupée de manifestes de fret aérien ou maritime seront raccordées lors de la phase logistique internationale de Dounia v2. Les opérations financières et confirmations de commandes restent pleinement actives.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            En attente des endpoints cargo v2
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="sm">
              <Link href="/admin/commandes" className="gap-1.5">
                Commandes & Paiements
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/stocks">Catalogue & Catégories</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
