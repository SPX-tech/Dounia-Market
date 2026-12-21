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
  Search,
} from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { createIdempotencyKey, v2Admin } from '@/lib/v2/client'
import type {
  AdminDisputeSummary,
  AdminPayoutSummary,
  AuditLogEntry,
  DisputeDecision,
} from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusBadge,
  formatDate,
  formatMoney,
  getErrorMessage,
  shortId,
} from '@/components/admin/admin-kit'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

function AdminFinancesInner() {
  const authStatus = useAuth((s) => s.status)
  const searchParams = useSearchParams()
  const initialTab = searchParams.get('tab')
  const defaultTab =
    initialTab === 'payouts' || initialTab === 'audit' ? initialTab : 'disputes'

  const [disputes, setDisputes] = useState<AdminDisputeSummary[]>([])
  const [payouts, setPayouts] = useState<AdminPayoutSummary[]>([])
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [disputeFilter, setDisputeFilter] = useState('frozen_dispute')
  const [payoutFilter, setPayoutFilter] = useState('requested')
  const [filterAction, setFilterAction] = useState('')
  const [filterResourceType, setFilterResourceType] = useState('')
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null)

  // Dispute modal
  const [disputeTarget, setDisputeTarget] = useState<AdminDisputeSummary | null>(null)
  const [decision, setDecision] = useState<DisputeDecision>('release_to_seller')
  const [disputeNote, setDisputeNote] = useState('')
  const disputeKeyRef = useRef<string | null>(null)
  const [busyDispute, setBusyDispute] = useState(false)

  // Payout modal
  const [payoutTarget, setPayoutTarget] = useState<AdminPayoutSummary | null>(null)
  const [payoutRef, setPayoutRef] = useState('')
  const payoutKeyRef = useRef<string | null>(null)
  const [busyPayout, setBusyPayout] = useState(false)

  const refreshAll = async (df: string, pf: string, action?: string, resourceType?: string) => {
    setLoading(true)
    const [dRes, pRes, lRes] = await Promise.allSettled([
      v2Admin.listDisputes({ status: df, limit: 100 }),
      v2Admin.listPayouts({ status: pf !== 'all' ? pf : undefined, limit: 100 }),
      v2Admin.listAuditLogs({
        action: action?.trim() || undefined,
        resource_type: resourceType?.trim() || undefined,
        limit: 60,
      }),
    ])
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
    ])
      .then(([dRes, pRes, lRes]) => {
        if (!active) return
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
  }, [authStatus, disputeFilter, payoutFilter])

  const handleResolveDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!disputeTarget) return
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
      toast.success(`Litige arbitré pour ${disputeTarget.order_reference}.`)
      setDisputeTarget(null)
      setDisputeNote('')
      disputeKeyRef.current = null
      await refreshAll(disputeFilter, payoutFilter, filterAction, filterResourceType)
    } catch (err) {
      toast.error(getErrorMessage(err, "Échec de l'arbitrage."))
    } finally {
      setBusyDispute(false)
    }
  }

  const handleConfirmPayout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payoutTarget || !payoutRef.trim()) return
    if (!payoutKeyRef.current) payoutKeyRef.current = createIdempotencyKey()
    const key = payoutKeyRef.current
    setBusyPayout(true)
    try {
      await v2Admin.confirmPayout(
        payoutTarget.id,
        { provider_ref: payoutRef.trim(), idempotency_key: key },
        key,
      )
      toast.success(`Retrait confirmé pour ${payoutTarget.seller_name}.`)
      setPayoutTarget(null)
      setPayoutRef('')
      payoutKeyRef.current = null
      await refreshAll(disputeFilter, payoutFilter, filterAction, filterResourceType)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Échec de la confirmation du retrait.'))
    } finally {
      setBusyPayout(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Litiges, retraits et audit"
        subtitle="Arbitrez les séquestres gelés, confirmez les retraits vendeurs et contrôlez le journal immuable."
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
            Litiges & Séquestres ({disputes.length})
          </TabsTrigger>
          <TabsTrigger value="payouts" className="gap-1.5">
            <Banknote className="h-4 w-4" aria-hidden="true" />
            Retraits vendeurs ({payouts.length})
          </TabsTrigger>
          <TabsTrigger value="audit" className="gap-1.5">
            <ScrollText className="h-4 w-4" aria-hidden="true" />
            Journal d'audit ({logs.length})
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
                <SelectItem value="held">En séquestre</SelectItem>
                <SelectItem value="releasable">Libérables</SelectItem>
                <SelectItem value="refunded">Remboursés</SelectItem>
                <SelectItem value="paid_out">Versés</SelectItem>
                <SelectItem value="all">Tous les séquestres</SelectItem>
              </SelectContent>
            </UiSelect>
          </div>

          {loading ? (
            <LoadingRows rows={5} />
          ) : disputes.length === 0 ? (
            <EmptyState
              title="Aucun dossier séquestre"
              hint="Aucun litige ou séquestre ne correspond à ce filtre."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Commande</th>
                    <th className="px-4 py-3 font-medium">Acheteur / Vendeur</th>
                    <th className="px-4 py-3 font-medium">Montant</th>
                    <th className="px-4 py-3 font-medium">Séquestre</th>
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
                          vs {d.seller_name} ({d.store_name})
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <p className="font-semibold text-foreground">
                          {formatMoney(d.gross_minor, d.currency)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          Net: {formatMoney(d.seller_net_minor, d.currency)}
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
                              setDecision('release_to_seller')
                              setDisputeNote('')
                              disputeKeyRef.current = null
                            }}
                          >
                            Arbitrer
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
                <SelectItem value="requested">Demandés</SelectItem>
                <SelectItem value="processing">En traitement</SelectItem>
                <SelectItem value="paid">Payés</SelectItem>
                <SelectItem value="failed">Échecs</SelectItem>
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
              <table className="w-full text-left text-sm">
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
                        <p className="text-muted-foreground">Palier {p.seller_tier}</p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium uppercase text-foreground">{p.destination_type}</p>
                        <p className="font-mono text-muted-foreground">{p.destination_masked}</p>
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
                              setPayoutRef(p.provider_ref || '')
                              payoutKeyRef.current = null
                            }}
                          >
                            Confirmer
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
                placeholder="Action (ex: user.roles_updated)"
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="bg-[#F6F7F5] pl-9 text-xs dark:bg-secondary/60"
              />
            </div>
            <Input
              placeholder="Type ressource (ex: user, order)"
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
            <EmptyState title="Aucune entrée d'audit" hint="Modifiez les filtres ou actualisez." />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full text-left text-sm">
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
                      <td className="px-4 py-3 font-mono text-xs font-medium text-foreground">
                        {entry.action}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {entry.actor_role || 'system'}
                        {entry.actor_id ? ` (${shortId(entry.actor_id)})` : ''}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {entry.resource_type}
                        {entry.resource_id ? `: ${shortId(entry.resource_id, 12)}` : ''}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => setSelectedLog(entry)}
                          aria-label="Inspecter les métadonnées"
                          title="Inspecter les métadonnées"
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
            <DialogTitle className="font-sans">Arbitrer le litige séquestre</DialogTitle>
            <DialogDescription>
              Commande {disputeTarget?.order_reference} |{' '}
              {disputeTarget ? formatMoney(disputeTarget.gross_minor, disputeTarget.currency) : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResolveDispute} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Décision irréversible *</Label>
              <UiSelect
                value={decision}
                onValueChange={(v) => {
                  setDecision(v as DisputeDecision)
                  disputeKeyRef.current = null
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="release_to_seller">Libérer les fonds au vendeur</SelectItem>
                  <SelectItem value="refund_buyer">Rembourser intégralement l'acheteur</SelectItem>
                </SelectContent>
              </UiSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="modal-dispute-note">Note interne d'arbitrage</Label>
              <Textarea
                id="modal-dispute-note"
                rows={3}
                value={disputeNote}
                onChange={(e) => setDisputeNote(e.target.value)}
                placeholder="Preuves vérifiées et justification..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDisputeTarget(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={busyDispute} className="gap-1.5">
                {busyDispute && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                Confirmer l'arbitrage
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Payout confirmation modal */}
      <Dialog open={Boolean(payoutTarget)} onOpenChange={(o) => !o && setPayoutTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans">Confirmer le retrait vendeur</DialogTitle>
            <DialogDescription>
              {payoutTarget?.seller_name} |{' '}
              {payoutTarget ? formatMoney(payoutTarget.amount_minor, payoutTarget.currency) : ''} vers{' '}
              {payoutTarget?.destination_masked}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleConfirmPayout} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="modal-payout-ref">Référence de virement / Mobile Money *</Label>
              <Input
                id="modal-payout-ref"
                value={payoutRef}
                onChange={(e) => {
                  setPayoutRef(e.target.value)
                  payoutKeyRef.current = null
                }}
                placeholder="Ex : BANK-WIRE-2026-44"
                className="font-mono text-xs"
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setPayoutTarget(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={busyPayout} className="gap-1.5">
                {busyPayout && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                Confirmer le versement
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Audit Metadata modal */}
      <Dialog open={Boolean(selectedLog)} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-mono text-base">{selectedLog?.action}</DialogTitle>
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
