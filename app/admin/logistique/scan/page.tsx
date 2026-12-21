'use client'

import Link from 'next/link'
import { Barcode, Clock, ArrowRight } from '@/components/icons'
import { PageHeader } from '@/components/admin/admin-kit'
import { Button } from '@/components/ui/button'

export default function LogisticsScanPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Terminal opérateur et scans colis"
        subtitle="Jalons hubs transfrontaliers et notifications clients."
      />

      <div className="rounded-2xl border border-dashed border-border bg-card p-8 shadow-soft sm:p-10">
        <div className="mx-auto max-w-xl text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
            <Barcode className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-xl font-bold text-foreground">
            Terminal de scan hub différé en v2
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            Le module de scan code-barres inter-hubs (réception origine, transit aérien, dédouanement, tri local) n'est pas encore exposé par l'API Go v2. Le suivi des expéditions actuelles s'effectue via les codes de suivi vendeur sur chaque sous-commande.
          </p>
          <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            En attente des endpoints logistiques v2
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="sm">
              <Link href="/admin/commandes" className="gap-1.5">
                Ouvrir Commandes & Paiements
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/finances">Finances & Audit</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
