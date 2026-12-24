'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2 } from '@/components/icons'
import { toast } from 'sonner'
import { v2Admin } from '@/lib/v2/client'
import { RETURN_REASON_LABELS } from '@/components/shop/v2-labels'
import type { AdminReturn, AdminReturnFilter } from '@/lib/v2/types'
import { EmptyState, LoadingRows, formatDate, formatMoney, getErrorMessage } from '@/components/admin/admin-kit'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupChip } from '@/components/ui/radio-group'
import { Select as UiSelect, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const STATUS: Record<string, string> = {
  requested: 'Attend le vendeur',
  accepted: "Attend l'article",
  refused: 'Refusé par le vendeur',
  cancelled: 'Annulé',
  refunded: 'Remboursé',
}

/** Returns between buyers and sellers. The team only steps in when they disagree. */
export function ReturnsTab() {
  const [filter, setFilter] = useState<AdminReturnFilter>('open')
  const [version, setVersion] = useState(0)
  const [loaded, setLoaded] = useState<{ key: string; rows: AdminReturn[] | null } | null>(null)
  const [target, setTarget] = useState<AdminReturn | null>(null)
  const [decision, setDecision] = useState<'refund' | 'close'>('refund')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const key = `${filter}:${version}`

  useEffect(() => {
    let active = true
    v2Admin
      .listReturns({ status: filter, limit: 100 })
      .then((res) => active && setLoaded({ key, rows: res.returns ?? [] }))
      .catch((err) => {
        if (!active) return
        setLoaded({ key, rows: null })
        toast.error(getErrorMessage(err, 'Impossible de charger les retours.'))
      })
    return () => {
      active = false
    }
  }, [filter, key])

  async function resolve(e: React.FormEvent) {
    e.preventDefault()
    if (!target) return
    setBusy(true)
    try {
      await v2Admin.resolveReturn(target.id, { decision, note: note.trim() })
      toast.success(decision === 'refund' ? "L'acheteur sera remboursé." : 'Retour clos.')
      setTarget(null)
      setVersion((v) => v + 1)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Décision impossible.'))
    } finally {
      setBusy(false)
    }
  }

  const rows = loaded?.key === key ? loaded.rows : undefined

  return (
    <div className="space-y-4">
      <UiSelect value={filter} onValueChange={(v) => setFilter(v as AdminReturnFilter)}>
        <SelectTrigger className="w-48 bg-card" aria-label="Retours affichés">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="open">En cours</SelectItem>
          <SelectItem value="refused">Refusés</SelectItem>
          <SelectItem value="closed">Terminés</SelectItem>
        </SelectContent>
      </UiSelect>

      {rows === undefined ? (
        <LoadingRows rows={4} />
      ) : rows === null ? (
        <EmptyState title="Chargement impossible" hint="Actualisez la page dans un instant." />
      ) : rows.length === 0 ? (
        <EmptyState title="Aucun retour" hint="Les demandes des acheteurs apparaissent ici." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
              <tr>
                <th className="px-4 py-3 font-medium">Commande</th>
                <th className="px-4 py-3 font-medium">Articles</th>
                <th className="px-4 py-3 font-medium">Motif</th>
                <th className="px-4 py-3 font-medium">Montant</th>
                <th className="px-4 py-3 font-medium">Étape</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70 align-top">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 text-xs">
                    <Link href={`/admin/commandes/${r.order_id}`} className="font-mono font-medium underline-offset-4 hover:underline">
                      {r.order_reference}
                    </Link>
                    <p className="mt-0.5 text-muted-foreground">
                      {r.buyer_name}, chez {r.store_name}
                    </p>
                  </td>
                  <td className="max-w-48 px-4 py-3 text-xs whitespace-pre-line break-words">{r.items}</td>
                  <td className="max-w-72 px-4 py-3 text-xs">
                    <p className="font-medium">{RETURN_REASON_LABELS[r.reason] ?? r.reason}</p>
                    <p className="mt-0.5 break-words text-muted-foreground">{r.details}</p>
                    {r.note && <p className="mt-1 break-words text-muted-foreground">Réponse : {r.note}</p>}
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                    <p className="font-mono font-semibold tabular-nums">{formatMoney(r.amount_minor, r.currency)}</p>
                    {r.cash && <p className="mt-0.5 text-muted-foreground">En espèces</p>}
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                    <p>{STATUS[r.status] ?? r.status}</p>
                    <p className="mt-0.5 text-muted-foreground">
                      depuis le {formatDate(r.closed_at || r.decided_at || r.created_at)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {(r.cash ? ['requested', 'accepted'] : ['requested', 'accepted', 'refused']).includes(r.status) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setTarget(r)
                          setDecision(r.cash ? 'close' : 'refund')
                          setNote('')
                        }}
                      >
                        {r.cash ? 'Clore' : 'Trancher'}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={target !== null} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {target?.cash ? 'Clore' : 'Trancher'} le retour {target?.order_reference}
            </DialogTitle>
            <DialogDescription>
              {target?.cash
                ? "Le vendeur a été payé en espèces : lui seul peut rendre l'argent et confirmer le remboursement. Clore met fin à la demande. L'acheteur et le vendeur liront votre explication."
                : "Rembourser prend l'argent sur le solde du vendeur. L'acheteur et le vendeur liront votre explication."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={resolve} className="space-y-4">
            {!target?.cash && (
              <RadioGroup
                aria-label="Décision"
                value={decision}
                onValueChange={(v) => setDecision(v as 'refund' | 'close')}
                className="flex flex-wrap gap-2"
              >
                <RadioGroupChip value="refund">Rembourser l&apos;acheteur</RadioGroupChip>
                {target?.status !== 'refused' && <RadioGroupChip value="close">Clore sans remboursement</RadioGroupChip>}
              </RadioGroup>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="return-note">Explication</Label>
              <Textarea
                id="return-note"
                rows={3}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  target?.cash
                    ? "L'acheteur et le vendeur se sont mis d'accord."
                    : 'Les photos montrent un défaut présent à la livraison.'
                }
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setTarget(null)} disabled={busy}>
                Revenir
              </Button>
              <Button type="submit" disabled={busy || note.trim().length < 10}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Enregistrer la décision
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
