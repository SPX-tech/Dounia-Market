'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { Search, CreditCard, RefreshCw, Loader2, ArrowRight } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { createIdempotencyKey, v2Admin } from '@/lib/v2/client'
import type { AdminOrderSummary } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusBadge,
  formatDate,
  formatMoney,
  getErrorMessage,
} from '@/components/admin/admin-kit'
import { PAYMENT_PROVIDER_LABELS } from '@/components/shop/v2-labels'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select as UiSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const ORDER_TABS = [
  { id: 'all', label: 'Toutes' },
  { id: 'pending_payment', label: 'Paiement attendu' },
  { id: 'confirmed', label: 'Paiement à la remise' },
  { id: 'paid', label: 'Payées' },
  { id: 'partially_fulfilled', label: 'Partielles' },
  { id: 'completed', label: 'Terminées' },
  { id: 'cancelled', label: 'Annulées' },
] as const

export default function AdminOrders() {
  const authStatus = useAuth((s) => s.status)

  const [orders, setOrders] = useState<AdminOrderSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('all')

  // Confirm manual payment modal
  const [confirmTarget, setConfirmTarget] = useState<AdminOrderSummary | null>(null)
  const [payRef, setPayRef] = useState('')
  const idemKeyRef = useRef<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  const reload = async (q: string, st: string, pf: string) => {
    setLoading(true)
    try {
      const res = await v2Admin.listOrders({
        q: q.trim() || undefined,
        status: st !== 'all' ? st : undefined,
        payment_status: pf !== 'all' ? pf : undefined,
        limit: 100,
      })
      setOrders(res.orders ?? [])
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de charger les commandes.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    const timer = setTimeout(() => {
      v2Admin
        .listOrders({
          q: search.trim() || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          payment_status: paymentFilter !== 'all' ? paymentFilter : undefined,
          limit: 100,
        })
        .then((res) => {
          if (active) setOrders(res.orders ?? [])
        })
        .catch(() => {
          if (active) setOrders([])
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 180)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [authStatus, search, statusFilter, paymentFilter])

  const openConfirmModal = (order: AdminOrderSummary) => {
    setConfirmTarget(order)
    setPayRef('')
    idemKeyRef.current = null
  }

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!confirmTarget || !payRef.trim()) return
    if (!idemKeyRef.current) idemKeyRef.current = createIdempotencyKey()
    const key = idemKeyRef.current
    setConfirming(true)
    try {
      await v2Admin.confirmOrderPayment(
        confirmTarget.id,
        { provider_ref: payRef.trim(), idempotency_key: key },
        key,
      )
      toast.success(`Paiement confirmé pour ${confirmTarget.reference}.`)
      setConfirmTarget(null)
      setPayRef('')
      idemKeyRef.current = null
      await reload(search, statusFilter, paymentFilter)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de confirmer ce paiement.'))
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commandes et paiements"
        subtitle="Consultez la file des commandes et validez les paiements manuels directement depuis la ligne."
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => reload(search, statusFilter, paymentFilter)}
              disabled={loading}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Actualiser
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/finances">Litiges & Retraits</Link>
            </Button>
          </div>
        }
      />

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            placeholder="Référence, client, email ou référence reçu..."
            value={search}
            onChange={(e) => {
              setLoading(true)
              setSearch(e.target.value)
            }}
            className="rounded-xl bg-[#F6F7F5] pl-9 dark:bg-secondary/60"
          />
        </div>

        <UiSelect
          value={paymentFilter}
          onValueChange={(v) => {
            setLoading(true)
            setPaymentFilter(v)
          }}
        >
          <SelectTrigger className="w-48 bg-card">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous paiements</SelectItem>
            <SelectItem value="pending">Paiement en attente</SelectItem>
            <SelectItem value="settled">Réglés</SelectItem>
            <SelectItem value="failed">Échecs</SelectItem>
          </SelectContent>
        </UiSelect>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {ORDER_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              if (tab.id !== statusFilter) {
                setLoading(true)
                setStatusFilter(tab.id)
              }
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === tab.id
                ? 'bg-[#0F2921] text-white'
                : 'bg-[#F6F7F5] text-muted-foreground hover:bg-[#EAECE7] hover:text-foreground dark:bg-secondary/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingRows rows={6} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="Aucune commande"
          hint="Les commandes créées par les acheteurs apparaîtront ici avec leur statut de paiement."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
              <tr>
                <th className="px-4 py-3 font-medium">Référence</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Total</th>
                <th className="px-4 py-3 font-medium">Paiement</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Date</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {orders.map((ord) => (
                <tr key={ord.id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/commandes/${encodeURIComponent(ord.id)}`}
                      className="font-mono text-xs font-semibold text-foreground hover:text-accent hover:underline"
                    >
                      {ord.reference}
                    </Link>
                    <p className="text-[11px] text-muted-foreground">
                      {ord.suborders_count} vendeur{ord.suborders_count > 1 ? 's' : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-medium text-foreground">{ord.buyer_name}</p>
                    <p className="text-muted-foreground">{ord.buyer_email || ord.buyer_phone || '-'}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                    {formatMoney(ord.total_minor, ord.currency)}
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="flex flex-col items-start gap-1">
                      <span className="font-medium text-muted-foreground">
                        {PAYMENT_PROVIDER_LABELS[ord.payment_provider || 'manual'] ??
                          ord.payment_provider}
                      </span>
                      {ord.payment_status && <StatusBadge status={ord.payment_status} />}
                      {ord.buyer_reference && ord.status === 'pending_payment' && (
                        <span className="max-w-40 truncate font-mono" title={ord.buyer_reference}>
                          {ord.buyer_reference}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={ord.status} />
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell whitespace-nowrap">
                    {formatDate(ord.created_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {ord.status === 'pending_payment' && ord.payment_provider === 'manual' && (
                        <Button
                          size="sm"
                          className="h-8 gap-1.5 text-xs"
                          onClick={() => openConfirmModal(ord)}
                        >
                          <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                          Valider
                        </Button>
                      )}
                      <Button asChild size="sm" variant="ghost" className="h-8 gap-1 text-xs">
                        <Link href={`/admin/commandes/${encodeURIComponent(ord.id)}`}>
                          Détails
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Confirm Manual Payment Modal */}
      <Dialog open={Boolean(confirmTarget)} onOpenChange={(o) => !o && setConfirmTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans">Confirmer le paiement manuel</DialogTitle>
            <DialogDescription>
              Commande <span className="font-mono font-semibold text-foreground">{confirmTarget?.reference}</span>{' '}
              | Montant:{' '}
              <span className="font-mono font-semibold text-foreground">
                {confirmTarget ? formatMoney(confirmTarget.total_minor, confirmTarget.currency) : ''}
              </span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmPayment} className="space-y-4">
            <div className="space-y-1.5">
              {confirmTarget?.buyer_reference && (
                <p className="pb-2 text-sm">
                  Référence donnée par l'acheteur :{' '}
                  <span className="font-mono font-semibold break-all">{confirmTarget.buyer_reference}</span>
                </p>
              )}
              <Label htmlFor="modal-pay-ref">Référence lue sur le compte</Label>
              <Input
                id="modal-pay-ref"
                value={payRef}
                onChange={(e) => {
                  setPayRef(e.target.value)
                  idemKeyRef.current = null
                }}
                className="font-mono"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Vérifiez le montant et la référence sur le compte Airtel, Moov ou bancaire avant de confirmer.
              </p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setConfirmTarget(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={confirming} className="gap-1.5">
                {confirming && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                Confirmer le paiement
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
