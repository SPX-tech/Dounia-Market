'use client'

import { use, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, CreditCard, Scale, Loader2, ScrollText } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { createIdempotencyKey, v2Admin, v2Orders, v2Sellers } from '@/lib/v2/client'
import type { AuditLogEntry, DisputeDecision, Order } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusBadge,
  formatDate,
  getAuditActionLabel,
  formatMoney,
  getErrorMessage,
} from '@/components/admin/admin-kit'
import { formatDeliveryAddressSummary } from '@/components/shop/v2-labels'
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

function DisputeForm({
  orderReference,
  suborderId,
  onResolved,
}: {
  orderReference: string
  suborderId: string
  onResolved: () => Promise<void>
}) {
  const [decision, setDecision] = useState<DisputeDecision | ''>('')
  const [note, setNote] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const idemKeyRef = useRef<string | null>(null)

  useEffect(() => {
    let active = true
    v2Admin.listDisputes({ q: orderReference, status: 'frozen_dispute' }).then(
      (res) => {
        const dispute = res.disputes?.find((d) => d.suborder_id === suborderId)
        if (active) setReason(dispute?.reason ?? '')
      },
      () => {
        if (active) setReason("Impossible de lire le message de l'acheteur. Rechargez la page.")
      },
    )
    return () => {
      active = false
    }
  }, [orderReference, suborderId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!decision) return
    idemKeyRef.current ??= createIdempotencyKey()
    const key = idemKeyRef.current
    setSaving(true)
    try {
      await v2Admin.resolveDispute(
        suborderId,
        { decision, note: note.trim() || undefined, idempotency_key: key },
        key,
      )
      toast.success('Litige tranché.')
      await onResolved()
    } catch (err) {
      toast.error(getErrorMessage(err, "La décision n'a pas pu être enregistrée."))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3 border-t border-border pt-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Scale className="h-4 w-4 text-rose-600" />
        Trancher le litige
      </h3>
      {reason && (
        <div className="text-sm">
          <p className="text-muted-foreground">L&apos;acheteur écrit :</p>
          <p className="mt-1 break-words whitespace-pre-wrap">{reason}</p>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`decision-${suborderId}`} className="text-xs">
            Décision
          </Label>
          <UiSelect
            value={decision}
            onValueChange={(v) => {
              setDecision(v as DisputeDecision)
              idemKeyRef.current = null
            }}
          >
            <SelectTrigger id={`decision-${suborderId}`} className="w-full">
              <SelectValue placeholder="Choisir" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="release_to_seller">Payer le vendeur</SelectItem>
              <SelectItem value="refund_buyer">Rembourser l'acheteur</SelectItem>
            </SelectContent>
          </UiSelect>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`note-${suborderId}`} className="text-xs">
            Raison (facultatif)
          </Label>
          <Textarea
            id={`note-${suborderId}`}
            rows={2}
            value={note}
            onChange={(e) => {
              setNote(e.target.value)
              idemKeyRef.current = null
            }}
          />
        </div>
      </div>
      <Button type="submit" size="sm" disabled={saving || !decision}>
        {saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
        Enregistrer la décision
      </Button>
    </form>
  )
}

export default function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const authStatus = useAuth((s) => s.status)

  const [order, setOrder] = useState<Order | null>(null)
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [sellerNames, setSellerNames] = useState<Record<string, string>>({})

  const [payRef, setPayRef] = useState('')
  const payIdemKeyRef = useRef<string | null>(null)
  const [confirmingPay, setConfirmingPay] = useState(false)

  const payment = order?.payment_intent
  const address = formatDeliveryAddressSummary(order?.delivery_address)
  const canConfirmPayment =
    payment?.provider === 'manual' && !['settled', 'refunded'].includes(payment.status)

  const reload = async () => {
    const [ord, audit] = await Promise.all([
      v2Orders.get(id),
      v2Admin.listAuditLogs({ resource_id: id, limit: 20 }),
    ])
    setOrder(ord)
    setLogs(audit.audit_logs ?? [])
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
          for (const sub of ordRes.value.suborders ?? []) {
            // The page stays usable without the names.
            v2Sellers.getPublic(sub.seller_id).then(
              (seller) => {
                const name = seller.business_name || seller.display_name
                if (active) setSellerNames((prev) => ({ ...prev, [sub.seller_id]: name }))
              },
              () => undefined,
            )
          }
        } else {
          setLoadError(getErrorMessage(ordRes.reason, 'Impossible de charger la commande.'))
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
      setPayRef('')
      payIdemKeyRef.current = null
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err, "Le paiement n'a pas pu être confirmé."))
    } finally {
      setConfirmingPay(false)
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
        title={order ? `Commande ${order.reference}` : 'Commande'}
        subtitle={order ? `Passée le ${formatDate(order.created_at)}` : undefined}
        action={order ? <StatusBadge status={order.status} /> : undefined}
      />

      {loading ? (
        <LoadingRows rows={5} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {order ? (
              <section className="rounded-2xl border border-border bg-card p-5">
                <h2 className="mb-4 font-sans font-semibold text-foreground">Articles</h2>
                <div className="space-y-4">
                  {(order.suborders ?? []).map((sub) => (
                    <div key={sub.id} className="rounded-lg border border-border p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium text-foreground">
                          {sellerNames[sub.seller_id] ?? 'Vendeur'}
                        </p>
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
                        <span>Part du vendeur</span>
                        <span className="font-semibold text-foreground tabular-nums">
                          {formatMoney(sub.seller_net_minor, sub.currency)}
                        </span>
                      </div>
                      {sub.status === 'disputed' && (
                        <DisputeForm
                          orderReference={order.reference}
                          suborderId={sub.id}
                          onResolved={reload}
                        />
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
                  <span className="text-sm text-muted-foreground">Total commande</span>
                  <span className="font-display text-lg font-bold tabular-nums">
                    {formatMoney(order.total_minor, order.currency)}
                  </span>
                </div>
                {address.recipient && (
                  <div className="mt-4 border-t border-border pt-4 text-sm">
                    <p className="text-muted-foreground">Remise à</p>
                    <p>
                      {address.recipient}
                      {address.phone && `, ${address.phone}`}
                    </p>
                    {address.lines.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                    {address.notes && <p>{address.notes}</p>}
                  </div>
                )}
              </section>
            ) : (
              <EmptyState
                title="Commande introuvable"
                hint={loadError}
              />
            )}

            <section className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="flex items-center gap-2 border-b border-border px-5 py-4">
                <ScrollText className="h-4 w-4 text-accent" />
                <h2 className="font-sans text-sm font-semibold text-foreground">
                  Décisions de l'équipe
                </h2>
              </div>
              {logs.length === 0 ? (
                <p className="p-6 text-center text-xs text-muted-foreground">
                  Aucune décision pour le moment.
                </p>
              ) : (
                <ul className="divide-y divide-border text-xs">
                  {logs.map((entry) => (
                    <li key={entry.id} className="flex items-center justify-between gap-4 p-4">
                      <div>
                        <p className="font-semibold text-foreground">
                          {getAuditActionLabel(entry.action)}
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
                    Confirmer le paiement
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
          </aside>
        </div>
      )}
    </div>
  )
}
