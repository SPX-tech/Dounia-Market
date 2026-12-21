'use client'

import Link from 'next/link'
import { History } from '@/components/icons'
import { Button } from '@/components/ui/button'

export default function LivreurHistory() {
  return (
    <div className="space-y-4">
      <h1 className="font-display text-2xl font-bold tracking-tight">Historique</h1>
      <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-soft">
        <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-secondary/50 text-muted-foreground">
          <History className="h-5 w-5" />
        </span>
        <p className="mt-3 font-display text-lg font-semibold text-foreground">
          Historique indisponible en v2
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          L'archivage des courses livrées sera activé avec le module coursiers de Dounia v2.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-5">
          <Link href="/livreur">Retour aux livraisons</Link>
        </Button>
      </div>
    </div>
  )
}
