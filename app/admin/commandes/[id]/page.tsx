'use client'

import { use, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CreditCard, Scale, Loader2, ScrollText } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { createIdempotencyKey, v2Admin, v2Orders } from '@/lib/v2/client'
import type { AuditLogEntry, DisputeDecision, Order } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusBadge,
  formatDate,
  formatMoney,
  getErrorMessage,
} from '@/components/admin/admin-kit'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select as UiSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

export default function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const authStatus = useAuth((s) => s.status)

  const [order, setOrder] = useState<Order | null>(null)
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)

  const [payRef, setPayRef] = useState('')
  const payIdemKeyRef = useRef<string | null>(null)
  const [confirmingPay, setConfirmingPay] = useState(false)

  const [targetSuborderId, setTargetSuborderId] = useState(id)
  const [decision, setDecision] = useState<DisputeDecision>('release_to_seller')
  const [disputeNote, setDisputeNote] = useState('')
  const disputeIdemKeyRef = useRef<string | null>(null)
  const [resolving, setResolving] = useState(false)

  const payment = order?.payment_intent
  const canConfirmPayment =
    payment?.provider === 'manual' && !['settled', 'refunded'].includes(payment.status)

  const reloadLogs = async () => {
    try {
      const res = await v2Admin.listAuditLogs({ resource_id: id, limit: 20 })
      setLogs(res.audit_logs ?? [])
    } catch {
      // Keep current logs
    }
  }

  useEffect(() => {
    if (authStatus !== 'authenticated' || !id) return
    let active = true

    Promise.allSettled([
      v2Orders.get(id),
      v2Admin.listAuditLogs({ resource_id: id, limit: 20 }),
    ])
      .then(([ordRes, logsRes]) => {
        if (!active) return
        if (ordRes.status === 'fulfilled') {
          setOrder(ordRes.value)
          const firstSub = ordRes.value.suborders?.[0]
          if (firstSub) setTargetSuborderId(firstSub.id)
        }
        if (logsRes.status === 'fulfilled') {
          setLogs(logsRes.value.audit_logs ?? [])
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authStatus, id])

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payRef.trim()) {
      toast.error('Saisissez la référence du paiement.')
      return
    }
    if (!payIdemKeyRef.current) payIdemKeyRef.current = createIdempotencyKey()
    const key = payIdemKeyRef.current
    setConfirmingPay(true)
    try {
      await v2Admin.confirmOrderPayment(
        id,
        { provider_ref: payRef.trim(), idempotency_key: key },
        key,
      )
      toast.success('Paiement confirmé.')
      setOrder(await v2Orders.get(id))
      setPayRef('')
      payIdemKeyRef.current = null
      await reloadLogs()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Échec de la confirmation de paiement.'))
    } finally {
      setConfirmingPay(false)
    }
  }

  const handleResolveDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!targetSuborderId.trim()) {
      toast.error("Renseignez l'identifiant de sous-commande.")
      return
    }
    if (!disputeIdemKeyRef.current) disputeIdemKeyRef.current = createIdempotencyKey()
    const key = disputeIdemKeyRef.current
    setResolving(true)
    try {
      const res = await v2Admin.resolveDispute(
        targetSuborderId.trim(),
        {
          decision,
          note: disputeNote.trim() || undefined,
          idempotency_key: key,
        },
        key,
      )
      toast.success(`Litige arbitré (${res.action}).`)
      setDisputeNote('')
      disputeIdemKeyRef.current = null
      await reloadLogs()
    } catch (err) {
      toast.error(getErrorMessage(err, "Échec de l'arbitrage de litige."))
    } finally {
      setResolving(false)
    }
  }

  return (
    <div className="space-y-6">
      <Link
        href="/admin/commandes"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour aux commandes
      </Link>

      <PageHeader
        title={order ? `Commande ${order.reference}` : `Ressource ${id}`}
        subtitle={
          order
            ? `Créée le ${formatDate(order.created_at)}`
            : 'Mode action administrative directe (détails acheteur non accessibles via GET /orders/{id} si la commande appartient à un autre compte).'
        }
        action={order ? <StatusBadge status={order.status} /> : undefined}
      />

      {loading ? (
        <LoadingRows rows={5} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {order ? (
              <section className="rounded-2xl border border-border bg-card p-5">
                <h2 className="mb-4 font-sans font-semibold text-foreground">
                  Sous-commandes ({order.suborders?.length ?? 0})
                </h2>
                <div className="space-y-4">
                  {(order.suborders ?? []).map((sub) => (
                    <div key={sub.id} className="rounded-lg border border-border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-mono text-xs font-semibold text-foreground">{sub.id}</p>
                        <StatusBadge status={sub.status} />
                      </div>
                      <ul className="mt-3 divide-y divide-border text-sm">
                        {(sub.items ?? []).map((it) => (
                          <li key={it.id} className="flex items-center justify-between py-2">
                            <span>
                              {it.title_snapshot}{' '}
                              <span className="text-muted-foreground">x{it.qty}</span>
                            </span>
                            <span className="font-medium tabular-nums">
                              {formatMoney(it.line_total_minor, sub.currency)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      <div className="mt-2 flex justify-between border-t border-border pt-2 text-xs text-muted-foreground">
                        <span>Net vendeur</span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {formatMoney(sub.seller_net_minor, sub.currency)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-sm text-muted-foreground">Total commande</span>
                  <span className="font-display text-lg font-bold tabular-nums">
                    {formatMoney(order.total_minor, order.currency)}
                  </span>
                </div>
              </section>
            ) : (
              <EmptyState
                title="Exécution admin prête"
                hint="Utilisez les formulaires ci-contre pour confirmer un paiement manuel ou arbitrer un litige lié à cet identifiant."
              />
            )}

            <section className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-2 border-b border-border px-5 py-4">
                <ScrollText className="h-4 w-4 text-accent" />
                <h2 className="font-sans text-sm font-semibold text-foreground">
                  Audit lié à {id}
                </h2>
              </div>
              {logs.length === 0 ? (
                <p className="p-6 text-center text-xs text-muted-foreground">
                  Aucune entrée d'audit pour cet identifiant.
                </p>
              ) : (
                <ul className="divide-y divide-border text-xs">
                  {logs.map((entry) => (
                    <li key={entry.id} className="flex items-center justify-between gap-4 p-4">
                      <div>
                        <p className="font-mono font-semibold text-foreground">{entry.action}</p>
                        <p className="text-muted-foreground">
                          {entry.resource_type} | {entry.actor_role || 'system'}
                        </p>
                      </div>
                      <span className="text-muted-foreground whitespace-nowrap">
                        {formatDate(entry.created_at)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <aside className="space-y-6">
            {canConfirmPayment && (
              <form
                onSubmit={handleConfirmPayment}
                className="space-y-4 rounded-2xl border border-border bg-card p-5"
              >
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-accent" />
                  <h2 className="font-sans text-sm font-semibold text-foreground">
                    Confirmer le paiement manuel
                  </h2>
                </div>
                <div className="space-y-1.5">
                  {payment.buyer_reference && (
                    <p className="pb-2 text-sm">
                      Référence donnée par l'acheteur :{' '}
                      <span className="font-mono font-semibold break-all">
                        {payment.buyer_reference}
                      </span>
                    </p>
                  )}
                  <Label htmlFor="detail-pay-ref" className="text-xs">
                    Référence lue sur le compte
                  </Label>
                  <Input
                    id="detail-pay-ref"
                    value={payRef}
                    onChange={(e) => {
                      setPayRef(e.target.value)
                      payIdemKeyRef.current = null
                    }}
                    className="font-mono text-xs"
                    required
                  />
                </div>
                <Button type="submit" size="sm" disabled={confirmingPay} className="w-full">
                  {confirmingPay ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Valider le paiement
                </Button>
              </form>
            )}

            <form
              onSubmit={handleResolveDispute}
              className="space-y-4 rounded-2xl border border-border bg-card p-5"
            >
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-rose-600" />
                <h2 className="font-sans text-sm font-semibold text-foreground">
                  Arbitrer un litige séquestre
                </h2>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="detail-sub-id" className="text-xs">
                  ID Sous-commande (suborder_id)
                </Label>
                <Input
                  id="detail-sub-id"
                  value={targetSuborderId}
                  onChange={(e) => {
                    setTargetSuborderId(e.target.value)
                    disputeIdemKeyRef.current = null
                  }}
                  className="font-mono text-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Décision</Label>
                <UiSelect
                  value={decision}
                  onValueChange={(v) => {
                    setDecision(v as DisputeDecision)
                    disputeIdemKeyRef.current = null
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="release_to_seller">Libérer au vendeur</SelectItem>
                    <SelectItem value="refund_buyer">Rembourser l'acheteur</SelectItem>
                  </SelectContent>
                </UiSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="detail-dispute-note" className="text-xs">
                  Note (optionnel)
                </Label>
                <Textarea
                  id="detail-dispute-note"
                  rows={2}
                  value={disputeNote}
                  onChange={(e) => setDisputeNote(e.target.value)}
                  className="text-xs"
                />
              </div>
              <Button type="submit" size="sm" disabled={resolving} className="w-full">
                {resolving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
                Enregistrer la décision
              </Button>
            </form>
          </aside>
        </div>
      )}
    </div>
  )
}
