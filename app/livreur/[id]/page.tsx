'use client'

import { use } from 'react'
import Link from 'next/link'
import { ArrowLeft, Package, Clock } from '@/components/icons'
import { Button } from '@/components/ui/button'

export default function LivreurDeliveryDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)

  return (
    <div className="space-y-4">
      <Link
        href="/livreur"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Livraisons
      </Link>

      <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-soft">
        <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
          <Package className="h-5 w-5" />
        </span>
        <h1 className="mt-3 font-display text-lg font-bold text-foreground">
          Course {decodeURIComponent(id)}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Le détail opérationnel et la mise à jour d'étape des courses livreurs seront disponibles avec les endpoints de livraison Go v2.
        </p>
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-medium text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          Module coursier différé
        </div>
        <div className="mt-6">
          <Button asChild variant="outline" size="sm">
            <Link href="/livreur">Retour aux livraisons</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
