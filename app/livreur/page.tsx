'use client'

import Link from 'next/link'
import { Truck, Clock } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/stores/auth'

export default function LivreurDeliveries() {
  const isAdmin = useAuth((s) => s.isAdmin)()

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Mes livraisons</h1>
        <p className="text-sm text-muted-foreground">Espace coursier Dounia Market v2</p>
      </div>

      <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center shadow-soft">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-accent/20 bg-accent/10 text-accent">
          <Truck className="h-6 w-6" />
        </span>
        <h2 className="mt-4 font-display text-lg font-bold text-foreground">
          Dispatch coursiers différé en v2
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          Le module mobile dédié aux tournées coursiers sera raccordé dès la disponibilité des endpoints de livraison dans l'API Go v2.
        </p>
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/40 px-3 py-1 text-xs font-medium text-muted-foreground">
          <Clock className="h-3.5 w-3.5" />
          En attente du module logistique v2
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/livreur/profil">Voir mon profil</Link>
          </Button>
          {isAdmin && (
            <Button asChild size="sm">
              <Link href="/admin/commandes">Ouvrir le back-office admin</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
