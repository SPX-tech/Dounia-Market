'use client'

import { useState } from 'react'
import { Eye, EyeOff, KeyRound, Loader2 } from '@/components/icons'
import { toast } from 'sonner'
import { v2Orders } from '@/lib/v2/client'
import { Button } from '@/components/ui/button'

export function HandoffPin({ suborderId, cash }: { suborderId: string; cash: boolean }) {
  const [pin, setPin] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function toggle() {
    if (pin) {
      setPin(null)
      return
    }
    setLoading(true)
    try {
      setPin((await v2Orders.handoffPin(suborderId)).pin)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Impossible d'afficher le code PIN.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm font-semibold">
          <KeyRound className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
          Votre code PIN de remise
        </p>
        <Button type="button" size="sm" variant="outline" onClick={toggle} disabled={loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : pin ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
          {pin ? 'Masquer' : 'Afficher le code'}
        </Button>
      </div>
      {pin && (
        <p
          className="mt-3 font-mono text-3xl font-bold tracking-[0.3em] text-primary tabular-nums"
          aria-live="polite"
        >
          {pin}
        </p>
      )}
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {cash
          ? "Vérifiez l'article, payez, puis donnez ce code au vendeur ou au livreur. Ne le donnez jamais avant."
          : "Donnez ce code au vendeur ou au livreur seulement après avoir vérifié l'article : il déclenche le paiement du vendeur."}
      </p>
    </div>
  )
}
