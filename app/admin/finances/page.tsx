'use client'

import { Suspense, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Scale,
  Banknote,
  ScrollText,
  RefreshCw,
  Eye,
  Loader2,
  RotateCcw,
  Search,
  Undo2,
} from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { V2ApiError, createIdempotencyKey, v2Admin } from '@/lib/v2/client'
import { PAYOUT_METHOD_LABELS, getSellerLevelLabel } from '@/components/shop/v2-labels'
import type {
  AdminDisputeSummary,
  AdminPayoutSummary,
  AdminRefund,
  AuditLogEntry,
  DisputeDecision,
} from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusBadge,
  formatDate,
  getActorLabel,
  getAuditActionLabel,
  getResourceLabel,
  formatMoney,
  getErrorMessage,
  shortId,
} from '@/components/admin/admin-kit'
import { ReturnsTab } from '@/components/admin/returns-tab'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

const REFUND_REASONS: Record<string, string> = {
  late_payment: 'Paiement reçu trop tard',
  seller_cancelled: 'Annulée par le vendeur',
  cancelled_by_buyer: "Annulée par l'acheteur",
  cancelled_by_admin: "Annulée par l'équipe",
  dispute: "Litige en faveur de l'acheteur",
  returned: 'Article rendu au vendeur',
  provider_refund: 'Remboursé par le prestataire',
}

/** The provider may already have paid the buyer back, without telling for which sale. */
function providerReturnedNote(r: AdminRefund) {
  return r.provider_returned_minor
    ? `Le prestataire a déjà rendu ${formatMoney(r.provider_returned_minor, r.currency)} sur cette commande.`
    : 'Le prestataire a déjà rendu de l\'argent sur cette commande, sans préciser le montant.'
}

/** Someone from the team sends a manual payout. A provider already sends the others. */
const isManualPayout = (p: AdminPayoutSummary) => !p.provider || p.provider === 'manual'

function AdminFinancesInner() {
  const authStatus = useAuth((s) => s.status)
  const searchParams = useSearchParams()
  const initialTab = searchParams.get('tab')
  const defaultTab =
    initialTab === 'payouts' || initialTab === 'refunds' || initialTab === 'returns' || initialTab === 'audit'
      ? initialTab
      : 'disputes'

  const [disputes, setDisputes] = useState<AdminDisputeSummary[]>([])
  const [payouts, setPayouts] = useState<AdminPayoutSummary[]>([])
  const [refunds, setRefunds] = useState<AdminRefund[]>([])
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [disputeFilter, setDisputeFilter] = useState('frozen_dispute')
  const [payoutFilter, setPayoutFilter] = useState('open')
  const [refundFilter, setRefundFilter] = useState<'due' | 'sent'>('due')
  const [filterAction, setFilterAction] = useState('')
  const [filterResourceType, setFilterResourceType] = useState('')
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null)

  // Dispute modal
  const [disputeTarget, setDisputeTarget] = useState<AdminDisputeSummary | null>(null)
  const [decision, setDecision] = useState<DisputeDecision | ''>('')
  const [disputeNote, setDisputeNote] = useState('')
  const disputeKeyRef = useRef<string | null>(null)
  const [busyDispute, setBusyDispute] = useState(false)

  // Payout modal
  const [payoutTarget, setPayoutTarget] = useState<AdminPayoutSummary | null>(null)
  const [payoutRef, setPayoutRef] = useState('')
  const payoutKeyRef = useRef<string | null>(null)
  const [refusing, setRefusing] = useState(false)
  const [refusalReason, setRefusalReason] = useState('')
  const [busyPayout, setBusyPayout] = useState(false)

  // Refund modal
  const [refundTarget, setRefundTarget] = useState<AdminRefund | null>(null)
  const [refundChecked, setRefundChecked] = useState(false)
  const [refundRef, setRefundRef] = useState('')
  const [busyRefund, setBusyRefund] = useState(false)

  const refreshAll = async (df: string, pf: string, action?: string, resourceType?: string) => {
    setLoading(true)
    const [dRes, pRes, lRes, rRes] = await Promise.allSettled([
      v2Admin.listDisputes({ status: df, limit: 100 }),
      v2Admin.listPayouts({ status: pf !== 'all' ? pf : undefined, limit: 100 }),
      v2Admin.listAuditLogs({
        action: action?.trim() || undefined,
        resource_type: resourceType?.trim() || undefined,
        limit: 60,
      }),
      v2Admin.listRefunds({ status: refundFilter, limit: 100 }),
    ])
    if (rRes.status === 'fulfilled') setRefunds(rRes.value.refunds ?? [])
    if (dRes.status === 'fulfilled') setDisputes(dRes.value.disputes ?? [])
    if (pRes.status === 'fulfilled') setPayouts(pRes.value.payouts ?? [])
    if (lRes.status === 'fulfilled') setLogs(lRes.value.audit_logs ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    Promise.allSettled([
      v2Admin.listDisputes({ status: disputeFilter, limit: 100 }),
      v2Admin.listPayouts({
        status: payoutFilter !== 'all' ? payoutFilter : undefined,
        limit: 100,
      }),
      v2Admin.listAuditLogs({ limit: 60 }),
      v2Admin.listRefunds({ status: refundFilter, limit: 100 }),
    ])
      .then(([dRes, pRes, lRes, rRes]) => {
        if (!active) return
        if (rRes.status === 'fulfilled') setRefunds(rRes.value.refunds ?? [])
        if (dRes.status === 'fulfilled') setDisputes(dRes.value.disputes ?? [])
        if (pRes.status === 'fulfilled') setPayouts(pRes.value.payouts ?? [])
        if (lRes.status === 'fulfilled') setLogs(lRes.value.audit_logs ?? [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authStatus, disputeFilter, payoutFilter, refundFilter])

  const handleConfirmRefund = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!refundTarget || !refundRef.trim()) return
    setBusyRefund(true)
    try {
      await v2Admin.confirmRefund(refundTarget.id, refundRef.trim(), refundChecked)
      toast.success(`Remboursement enregistré pour ${refundTarget.buyer_name}.`)
      setRefundTarget(null)
      setRefundRef('')
      await refreshAll(disputeFilter, payoutFilter, filterAction, filterResourceType)
    } catch (err) {
      toast.error(getErrorMessage(err, "Échec de l'enregistrement du remboursement."), { duration: 10_000 })
      if (err instanceof V2ApiError && err.status === 409) {
        // The provider has just announced something: show it, or close if this refund is settled.
        const fresh = await v2Admin.listRefunds({ status: 'due', limit: 100 }).catch(() => null)
        if (fresh) setRefundTarget(fresh.refunds?.find((r) => r.id === refundTarget.id) ?? null)
        await refreshAll(disputeFilter, payoutFilter, filterAction, filterResourceType)
      }
    } finally {
      setBusyRefund(false)
    }
  }

  const handleResolveDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!disputeTarget || !decision) return
    if (!disputeKeyRef.current) disputeKeyRef.current = createIdempotencyKey()
    const key = disputeKeyRef.current
    setBusyDispute(true)
    try {
      await v2Admin.resolveDispute(
        disputeTarget.suborder_id,
        {
          decision,
          note: disputeNote.trim() || undefined,
          idempotency_key: key,
        },
        key,
      )
      toast.success(`Litige tranché pour ${disputeTarget.order_reference}.`)
      setDisputeTarget(null)
      setDisputeNote('')
      disputeKeyRef.current = null
      await refreshAll(disputeFilter, payoutFilter, filterAction, filterResourceType)
    } catch (err) {
      toast.error(getErrorMessage(err, "La décision n'a pas pu être enregistrée."))
    } finally {
      setBusyDispute(false)
    }
  }

  const handlePayout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payoutTarget || !(refusing ? refusalReason : payoutRef).trim()) return
    if (!payoutKeyRef.current) payoutKeyRef.current = createIdempotencyKey()
    const key = payoutKeyRef.current
    setBusyPayout(true)
    try {
      if (refusing) {
        await v2Admin.rejectPayout(payoutTarget.id, refusalReason.trim())
        toast.success(`Retrait refusé. L'argent est rendu à ${payoutTarget.seller_name}.`)
      } else {
        await v2Admin.confirmPayout(
          payoutTarget.id,
          { provider_ref: payoutRef.trim(), idempotency_key: key },
          key,
        )
        toast.success(`Retrait payé pour ${payoutTarget.seller_name}.`)
      }
      setPayoutTarget(null)
      setPayoutRef('')
      payoutKeyRef.current = null
      await refreshAll(disputeFilter, payoutFilter, filterAction, filterResourceType)
    } catch (err) {
      const alreadyClosed = err instanceof V2ApiError && err.status === 409
      toast.error(
        alreadyClosed
          ? 'Ce retrait a déjà été traité. Actualisez la liste.'
          : getErrorMessage(err, "Le retrait n'a pas pu être traité."),
      )
    } finally {
      setBusyPayout(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Litiges, retraits et remboursements"
        subtitle="Tranchez les litiges, confirmez les versements aux vendeurs et les remboursements aux acheteurs."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              refreshAll(disputeFilter, payoutFilter, filterAction, filterResourceType)
            }
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Actualiser
          </Button>
        }
      />

      <Tabs defaultValue={defaultTab}>
        <TabsList className="mb-5 w-full justify-start overflow-x-auto sm:w-fit">
          <TabsTrigger value="disputes" className="gap-1.5">
            <Scale className="h-4 w-4" aria-hidden="true" />
            Litiges ({disputes.length})
          </TabsTrigger>
          <TabsTrigger value="payouts" className="gap-1.5">
            <Banknote className="h-4 w-4" aria-hidden="true" />
            Retraits vendeurs ({payouts.length})
          </TabsTrigger>
          <TabsTrigger value="returns" className="gap-1.5">
            <Undo2 className="h-4 w-4" aria-hidden="true" />
            Retours
          </TabsTrigger>
          <TabsTrigger value="refunds" className="gap-1.5">
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Remboursements ({refunds.length})
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-1.5">
            <ScrollText className="h-4 w-4" aria-hidden="true" />
            Journal ({logs.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="disputes" className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <UiSelect
              value={disputeFilter}
              onValueChange={(v) => {
                setLoading(true)
                setDisputeFilter(v)
              }}
            >
              <SelectTrigger className="w-52 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="frozen_dispute">Litiges gelés</SelectItem>
                <SelectItem value="held">Argent bloqué</SelectItem>
                <SelectItem value="releasable">Libérables</SelectItem>
                <SelectItem value="refunded">Remboursés</SelectItem>
                <SelectItem value="paid_out">Versés</SelectItem>
                <SelectItem value="all">Toutes les ventes</SelectItem>
              </SelectContent>
            </UiSelect>
          </div>

          {loading ? (
            <LoadingRows rows={5} />
          ) : disputes.length === 0 ? (
            <EmptyState
              title="Aucun dossier"
              hint="Rien ne correspond à ce filtre."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Commande</th>
                    <th className="px-4 py-3 font-medium">Acheteur / Vendeur</th>
                    <th className="px-4 py-3 font-medium">Montant</th>
                    <th className="px-4 py-3 font-medium">Argent</th>
                    <th className="px-4 py-3 font-medium">Mis à jour</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {disputes.map((d) => (
                    <tr key={d.escrow_id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold">{d.order_reference}</p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {shortId(d.suborder_id, 10)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-foreground">{d.buyer_name}</p>
                        <p className="text-muted-foreground">
                          chez {d.seller_name} ({d.store_name})
                        </p>
                        {d.reason && <p className="mt-1 line-clamp-2 max-w-xs">« {d.reason} »</p>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <p className="font-semibold text-foreground">
                          {formatMoney(d.gross_minor, d.currency)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Part du vendeur : {formatMoney(d.seller_net_minor, d.currency)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={d.escrow_status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(d.disputed_at || d.updated_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {d.escrow_status === 'frozen_dispute' ? (
                          <Button
                            size="sm"
                            onClick={() => {
                              setDisputeTarget(d)
                              setDecision('')
                              setDisputeNote('')
                              disputeKeyRef.current = null
                            }}
                          >
                            Trancher
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="payouts" className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <UiSelect
              value={payoutFilter}
              onValueChange={(v) => {
                setLoading(true)
                setPayoutFilter(v)
              }}
            >
              <SelectTrigger className="w-48 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="open">À payer</SelectItem>
                <SelectItem value="paid">Payés</SelectItem>
                <SelectItem value="failed">Refusés</SelectItem>
                <SelectItem value="all">Tous les retraits</SelectItem>
              </SelectContent>
            </UiSelect>
          </div>

          {loading ? (
            <LoadingRows rows={5} />
          ) : payouts.length === 0 ? (
            <EmptyState
              title="Aucun retrait"
              hint="Aucune demande de retrait vendeur ne correspond à ce filtre."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Vendeur</th>
                    <th className="px-4 py-3 font-medium">Destination</th>
                    <th className="px-4 py-3 font-medium">Montant</th>
                    <th className="px-4 py-3 font-medium">Statut</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {payouts.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-foreground">{p.seller_name}</p>
                        <p className="text-muted-foreground">{getSellerLevelLabel(p.seller_tier)}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-foreground">
                          {PAYOUT_METHOD_LABELS[p.destination_type] ?? p.destination_type}
                        </p>
                        <p className="font-mono text-muted-foreground">{p.destination_masked}</p>
                        {!isManualPayout(p) && (
                          <p className="text-muted-foreground">Envoyé par {p.provider}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {formatMoney(p.amount_minor, p.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(p.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.status === 'requested' || p.status === 'processing' ? (
                          <Button
                            size="sm"
                            onClick={() => {
                              setPayoutTarget(p)
                              setPayoutRef(isManualPayout(p) ? '' : (p.provider_ref ?? ''))
                              setRefusing(false)
                              setRefusalReason('')
                              payoutKeyRef.current = null
                            }}
                          >
                            Traiter
                          </Button>
                        ) : (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {p.provider_ref || '-'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="returns">
          <ReturnsTab />
        </TabsContent>

        <TabsContent value="refunds" className="space-y-4">
          <UiSelect
            value={refundFilter}
            onValueChange={(v) => {
              setLoading(true)
              setRefundFilter(v as 'due' | 'sent')
            }}
          >
            <SelectTrigger className="w-48 bg-card">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="due">À envoyer</SelectItem>
              <SelectItem value="sent">Envoyés</SelectItem>
            </SelectContent>
          </UiSelect>

          {loading ? (
            <LoadingRows rows={5} />
          ) : refunds.length === 0 ? (
            <EmptyState
              title="Aucun remboursement"
              hint={
                refundFilter === 'due'
                  ? "Vous ne devez rien aux acheteurs pour l'instant."
                  : "Aucun remboursement n'a encore été envoyé."
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Acheteur</th>
                    <th className="px-4 py-3 font-medium">Commande</th>
                    <th className="px-4 py-3 font-medium">Motif</th>
                    <th className="px-4 py-3 font-medium">Montant</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {refunds.map((r) => (
                    <tr key={r.id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-foreground">{r.buyer_name}</p>
                        <p className="text-muted-foreground">{r.buyer_phone || r.buyer_email}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-mono font-medium text-foreground">{r.order_reference}</p>
                        {r.payment_ref && (
                          <p className="font-mono text-muted-foreground">
                            Paiement : {shortId(r.payment_ref, 16)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {REFUND_REASONS[r.reason] ?? r.reason}
                        {r.status === 'due' && r.provider_returned_minor !== undefined && (
                          <p className="mt-1 max-w-xs font-medium text-amber-800 dark:text-amber-300">
                            {providerReturnedNote(r)}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        {formatMoney(r.amount_minor, r.currency)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(r.sent_at || r.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {r.status === 'due' ? (
                          <Button
                            size="sm"
                            onClick={() => {
                              setRefundTarget(r)
                              setRefundRef('')
                              setRefundChecked(false)
                            }}
                          >
                            Marquer envoyé
                          </Button>
                        ) : (
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {r.provider_ref || '-'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              refreshAll(disputeFilter, payoutFilter, filterAction, filterResourceType)
            }}
            className="grid gap-3 sm:grid-cols-3"
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                placeholder="Action, par exemple payout.confirmed"
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="bg-[#F6F7F5] pl-9 text-xs dark:bg-secondary/60"
              />
            </div>
            <Input
              placeholder="Type, par exemple order"
              value={filterResourceType}
              onChange={(e) => setFilterResourceType(e.target.value)}
              className="bg-[#F6F7F5] text-xs dark:bg-secondary/60"
            />
            <Button type="submit" variant="outline" size="sm">
              Filtrer le journal
            </Button>
          </form>

          {loading ? (
            <LoadingRows rows={6} />
          ) : logs.length === 0 ? (
            <EmptyState title="Rien dans le journal" hint="Modifiez les filtres ou actualisez." />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Acteur</th>
                    <th className="px-4 py-3 font-medium">Ressource</th>
                    <th className="px-4 py-3 text-right font-medium">Détails</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {logs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        #{entry.id}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(entry.created_at)}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-foreground">
                        {getAuditActionLabel(entry.action)}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {getActorLabel(entry.actor_role)}
                        {entry.actor_id ? ` (${shortId(entry.actor_id)})` : ''}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {getResourceLabel(entry.resource_type)}
                        {entry.resource_id ? `: ${shortId(entry.resource_id, 12)}` : ''}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setSelectedLog(entry)}
                          aria-label="Voir le détail"
                          title="Voir le détail"
                        >
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Dispute arbitration modal */}
      <Dialog open={Boolean(disputeTarget)} onOpenChange={(o) => !o && setDisputeTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans">Trancher le litige</DialogTitle>
            <DialogDescription>
              Commande {disputeTarget?.order_reference} |{' '}
              {disputeTarget ? formatMoney(disputeTarget.gross_minor, disputeTarget.currency) : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResolveDispute} className="space-y-4">
            {disputeTarget?.reason && (
              <div className="text-sm">
                <p className="text-muted-foreground">{disputeTarget.buyer_name} écrit :</p>
                <p className="mt-1 max-h-40 overflow-y-auto break-words whitespace-pre-wrap">
                  {disputeTarget.reason}
                </p>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="dispute-decision">Décision (définitive)</Label>
              <UiSelect
                value={decision}
                onValueChange={(v) => {
                  setDecision(v as DisputeDecision)
                  disputeKeyRef.current = null
                }}
              >
                <SelectTrigger id="dispute-decision" className="w-full">
                  <SelectValue placeholder="Choisir" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="release_to_seller">Payer le vendeur</SelectItem>
                  <SelectItem value="refund_buyer">Rembourser l'acheteur</SelectItem>
                </SelectContent>
              </UiSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="modal-dispute-note">Raison (facultatif)</Label>
              <Textarea
                id="modal-dispute-note"
                rows={3}
                value={disputeNote}
                onChange={(e) => setDisputeNote(e.target.value)}
                placeholder="Ce que vous avez vérifié"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDisputeTarget(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={busyDispute || !decision} className="gap-1.5">
                {busyDispute && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                Enregistrer la décision
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Refund confirmation modal */}
      <Dialog open={Boolean(refundTarget)} onOpenChange={(o) => !o && setRefundTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans">Remboursement envoyé ?</DialogTitle>
            <DialogDescription>
              {refundTarget &&
                `Envoyez d'abord ${formatMoney(refundTarget.amount_minor, refundTarget.currency)} à ${refundTarget.buyer_name}, puis notez ici la référence du transfert.`}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmRefund} className="space-y-4">
            {refundTarget?.provider_returned_minor !== undefined && (
              <div className="space-y-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm text-amber-950">
                <p role="alert">
                  {providerReturnedNote(refundTarget)} C&apos;est peut-être ce remboursement : vérifiez chez lui avant
                  d&apos;envoyer l&apos;argent.
                </p>
                <label className="flex cursor-pointer items-start gap-2.5 font-medium">
                  <Checkbox
                    checked={refundChecked}
                    onCheckedChange={(v) => setRefundChecked(v === true)}
                    className="mt-0.5 border-amber-700 bg-white"
                  />
                  <span>J&apos;ai vérifié, l&apos;acheteur n&apos;a pas déjà reçu cet argent.</span>
                </label>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="refund-ref">Référence du transfert</Label>
              <Input
                id="refund-ref"
                value={refundRef}
                maxLength={128}
                onChange={(e) => setRefundRef(e.target.value)}
                placeholder="Ex : numéro de transaction Mobile Money"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRefundTarget(null)}>
                Retour
              </Button>
              <Button type="submit" disabled={
                  busyRefund ||
                  !refundRef.trim() ||
                  (refundTarget?.provider_returned_minor !== undefined && !refundChecked)
                }>
                {busyRefund && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Marquer envoyé
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(payoutTarget)} onOpenChange={(o) => !o && setPayoutTarget(null)}>
        <DialogContent className="sm:max-w-md">
          {payoutTarget && (
            <>
              <DialogHeader>
                <DialogTitle className="font-sans">
                  {refusing ? 'Refuser le retrait' : `Retrait de ${payoutTarget.seller_name}`}
                </DialogTitle>
                <DialogDescription>
                  {refusing
                    ? "Seulement si l'argent n'a pas été envoyé. Le montant revient dans le portefeuille du vendeur."
                    : isManualPayout(payoutTarget)
                      ? "Envoyez l'argent sur ce compte, puis notez la référence de l'envoi."
                      : `${payoutTarget.provider} envoie déjà cet argent : ne le payez pas vous-même. Confirmez après avoir vu l'envoi chez ce prestataire.`}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handlePayout} className="space-y-4">
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 border-y border-border py-3 text-sm">
                  <dt className="text-muted-foreground">Montant</dt>
                  <dd className="text-right font-semibold tabular-nums">
                    {formatMoney(payoutTarget.amount_minor, payoutTarget.currency)}
                  </dd>
                  <dt className="text-muted-foreground">
                    {PAYOUT_METHOD_LABELS[payoutTarget.destination_type] ?? payoutTarget.destination_type}
                  </dt>
                  <dd className="text-right font-mono break-all">{payoutTarget.destination_masked}</dd>
                </dl>
                {refusing ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="modal-payout-reason">Raison</Label>
                    <Textarea
                      id="modal-payout-reason"
                      value={refusalReason}
                      onChange={(e) => setRefusalReason(e.target.value)}
                      placeholder="Ex : le numéro n'existe pas"
                      maxLength={300}
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      Gardée dans le journal. Le vendeur reçoit un message lui demandant de vérifier ses coordonnées.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="modal-payout-ref">Référence de l&apos;envoi</Label>
                    <Input
                      id="modal-payout-ref"
                      value={payoutRef}
                      onChange={(e) => {
                        setPayoutRef(e.target.value)
                        payoutKeyRef.current = null
                      }}
                      placeholder="Ex : CI261224.1530.A12345"
                      maxLength={200}
                      className="font-mono"
                      required
                    />
                  </div>
                )}
                <DialogFooter>
                  {(refusing || isManualPayout(payoutTarget)) && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busyPayout}
                      onClick={() => setRefusing(!refusing)}
                    >
                      {refusing ? 'Retour' : 'Refuser'}
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant={refusing ? 'destructive' : 'default'}
                    disabled={busyPayout || !(refusing ? refusalReason : payoutRef).trim()}
                  >
                    {busyPayout && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    {refusing ? "Rendre l'argent au vendeur" : "J'ai envoyé l'argent"}
                  </Button>
                </DialogFooter>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Audit Metadata modal */}
      <Dialog open={Boolean(selectedLog)} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base">
              {selectedLog && getAuditActionLabel(selectedLog.action)}
            </DialogTitle>
            <DialogDescription>
              Entrée #{selectedLog?.id} | {formatDate(selectedLog?.created_at)}
            </DialogDescription>
          </DialogHeader>
          <pre className="max-h-72 overflow-auto rounded-xl bg-[#F6F7F5] p-4 font-mono text-xs text-foreground dark:bg-secondary/50">
            {JSON.stringify(
              {
                actor_id: selectedLog?.actor_id,
                actor_role: selectedLog?.actor_role,
                resource_type: selectedLog?.resource_type,
                resource_id: selectedLog?.resource_id,
                request_id: selectedLog?.request_id,
                metadata: selectedLog?.metadata,
              },
              null,
              2,
            )}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function AdminFinances() {
  return (
    <Suspense fallback={<LoadingRows rows={6} />}>
      <AdminFinancesInner />
    </Suspense>
  )
}
