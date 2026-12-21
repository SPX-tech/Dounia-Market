'use client'

import Link from 'next/link'
import { Truck, Clock, ArrowRight } from '@/components/icons'
import { PageHeader } from '@/components/admin/admin-kit'
import { Button } from '@/components/ui/button'

export default function AdminLivreurs() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Flotte livreurs"
        subtitle="Affectation et gestion des coursiers locaux."
      />

      <div className="rounded-2xl border border-dashed border-border bg-card p-8 shadow-soft sm:p-10">
        <div className="mx-auto max-w-xl text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
            <Truck className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-foreground">
            Module coursiers différé en v2
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Les endpoints dédiés à la gestion de flotte livreurs et aux assignations automatiques de courses seront intégrés dans une prochaine version du backend Go v2. En attendant, les vendeurs gèrent directement leurs modes de remise (retrait, livraison locale, expédition) avec code de suivi et confirmation par code PIN.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            Planifié après la mise en production du noyau v2
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="sm">
              <Link href="/admin/commandes" className="gap-1.5">
                Commandes & Paiements
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/clients">Gérer les comptes utilisateurs</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
