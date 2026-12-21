'use client'

import { useEffect, useRef, useState } from 'react'
import {
  CreditCard,
  Scale,
  Banknote,
  ShieldAlert,
  ScrollText,
  RefreshCw,
  Eye,
  Loader2,
} from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { createIdempotencyKey, v2Admin } from '@/lib/v2/client'
import type { AuditLogEntry, DashboardStats, DisputeDecision } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatCard,
  formatDate,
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

export default function AdminFinances() {
  const authStatus = useAuth((s) => s.status)

  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)

  // Filters for audit logs
  const [filterAction, setFilterAction] = useState('')
  const [filterResourceType, setFilterResourceType] = useState('')
  const [filterResourceId, setFilterResourceId] = useState('')
  const [selectedLog, setSelectedLog] = useState<AuditLogEntry | null>(null)

  // Action 1: manual payment confirmation
  const [orderId, setOrderId] = useState('')
  const [payRef, setPayRef] = useState('')
  const payIdemKeyRef = useRef<string | null>(null)
  const [busyPay, setBusyPay] = useState(false)

  // Action 2: dispute resolution (with confirmation modal)
  const [suborderId, setSuborderId] = useState('')
  const [decision, setDecision] = useState<DisputeDecision>('release_to_seller')
  const [disputeNote, setDisputeNote] = useState('')
  const disputeIdemKeyRef = useRef<string | null>(null)
  const [confirmDisputeOpen, setConfirmDisputeOpen] = useState(false)
  const [busyDispute, setBusyDispute] = useState(false)

  // Action 3: manual payout confirmation
  const [payoutId, setPayoutId] = useState('')
  const [payoutRef, setPayoutRef] = useState('')
  const payoutIdemKeyRef = useRef<string | null>(null)
  const [busyPayout, setBusyPayout] = useState(false)

  const fetchLogs = async (action?: string, resourceType?: string, resourceId?: string) => {
    setLoading(true)
    const [dashRes, logsRes] = await Promise.allSettled([
      v2Admin.dashboard(),
      v2Admin.listAuditLogs({
        action: action?.trim() || undefined,
        resource_type: resourceType?.trim() || undefined,
        resource_id: resourceId?.trim() || undefined,
        limit: 50,
      }),
    ])
    if (dashRes.status === 'fulfilled') setStats(dashRes.value)
    if (logsRes.status === 'fulfilled') setLogs(logsRes.value.audit_logs ?? [])
    if (logsRes.status === 'rejected') {
      toast.error(getErrorMessage(logsRes.reason, "Impossible de charger le journal d'audit."))
    }
    setLoading(false)
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    Promise.allSettled([v2Admin.dashboard(), v2Admin.listAuditLogs({ limit: 50 })])
      .then(([dashRes, logsRes]) => {
        if (!active) return
        if (dashRes.status === 'fulfilled') setStats(dashRes.value)
        if (logsRes.status === 'fulfilled') setLogs(logsRes.value.audit_logs ?? [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authStatus])

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!orderId.trim() || !payRef.trim()) return
    if (!payIdemKeyRef.current) payIdemKeyRef.current = createIdempotencyKey()
    const key = payIdemKeyRef.current
    setBusyPay(true)
    try {
      const res = await v2Admin.confirmOrderPayment(
        orderId.trim(),
        { provider_ref: payRef.trim(), idempotency_key: key },
        key,
      )
      toast.success(`Paiement manuel confirmé (${res.resource_id}).`)
      setOrderId('')
      setPayRef('')
      payIdemKeyRef.current = null
      await fetchLogs(filterAction, filterResourceType, filterResourceId)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Échec de la confirmation du paiement.'))
    } finally {
      setBusyPay(false)
    }
  }

  const handleExecuteDispute = async () => {
    if (!suborderId.trim()) return
    if (!disputeIdemKeyRef.current) disputeIdemKeyRef.current = createIdempotencyKey()
    const key = disputeIdemKeyRef.current
    setBusyDispute(true)
    try {
      const res = await v2Admin.resolveDispute(
        suborderId.trim(),
        {
          decision,
          note: disputeNote.trim() || undefined,
          idempotency_key: key,
        },
        key,
      )
      toast.success(`Litige résolu (${res.action}).`)
      setConfirmDisputeOpen(false)
      setSuborderId('')
      setDisputeNote('')
      disputeIdemKeyRef.current = null
      await fetchLogs(filterAction, filterResourceType, filterResourceId)
    } catch (err) {
      toast.error(getErrorMessage(err, "Échec de l'arbitrage."))
    } finally {
      setBusyDispute(false)
    }
  }

  const handleConfirmPayout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payoutId.trim() || !payoutRef.trim()) return
    if (!payoutIdemKeyRef.current) payoutIdemKeyRef.current = createIdempotencyKey()
    const key = payoutIdemKeyRef.current
    setBusyPayout(true)
    try {
      const res = await v2Admin.confirmPayout(
        payoutId.trim(),
        { provider_ref: payoutRef.trim(), idempotency_key: key },
        key,
      )
      toast.success(`Retrait manuel confirmé (${res.resource_id}).`)
      setPayoutId('')
      setPayoutRef('')
      payoutIdemKeyRef.current = null
      await fetchLogs(filterAction, filterResourceType, filterResourceId)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Échec de la confirmation du retrait.'))
    } finally {
      setBusyPayout(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Finances, litiges et audit"
        subtitle="Exécutez les confirmations manuelles idempotentes et consultez le journal d'audit."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchLogs(filterAction, filterResourceType, filterResourceId)}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualiser
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Paiements manuels"
          value={stats?.pending_manual_payments_count ?? '-'}
          icon={<CreditCard className="h-5 w-5" />}
        />
        <StatCard
          label="Litiges séquestre"
          value={stats?.disputed_escrows_count ?? '-'}
          icon={<Scale className="h-5 w-5" />}
        />
        <StatCard
          label="Retraits manuels"
          value={stats?.pending_manual_payouts_count ?? '-'}
          icon={<Banknote className="h-5 w-5" />}
        />
        <StatCard
          label="Signalements ouverts"
          value={stats?.open_reports_count ?? '-'}
          icon={<ShieldAlert className="h-5 w-5" />}
        />
      </div>

      {/* Workbench Tabs */}
      <div className="rounded-xl border border-border bg-card p-6 shadow-soft">
        <Tabs defaultValue="payment">
          <TabsList className="mb-5 w-full justify-start overflow-x-auto sm:w-fit">
            <TabsTrigger value="payment" className="gap-1.5">
              <CreditCard className="h-4 w-4" />
              Paiement manuel
            </TabsTrigger>
            <TabsTrigger value="dispute" className="gap-1.5">
              <Scale className="h-4 w-4" />
              Arbitrage litige
            </TabsTrigger>
            <TabsTrigger value="payout" className="gap-1.5">
              <Banknote className="h-4 w-4" />
              Retrait manuel
            </TabsTrigger>
          </TabsList>

          <TabsContent value="payment">
            <form onSubmit={handleConfirmPayment} className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="fin-order-id">ID Commande (order_id) *</Label>
                <Input
                  id="fin-order-id"
                  value={orderId}
                  onChange={(e) => {
                    setOrderId(e.target.value)
                    payIdemKeyRef.current = null
                  }}
                  placeholder="UUID"
                  className="font-mono text-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fin-pay-ref">Référence prestataire *</Label>
                <Input
                  id="fin-pay-ref"
                  value={payRef}
                  onChange={(e) => {
                    setPayRef(e.target.value)
                    payIdemKeyRef.current = null
                  }}
                  placeholder="Ex : AIRTEL-2026-091"
                  className="font-mono text-xs"
                  required
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={busyPay} className="w-full gap-2">
                  {busyPay && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirmer le paiement
                </Button>
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-3">
                Clé d'idempotence générée automatiquement par opération.
              </p>
            </form>
          </TabsContent>

          <TabsContent value="dispute">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!suborderId.trim()) {
                  toast.error("Renseignez l'identifiant de la sous-commande.")
                  return
                }
                setConfirmDisputeOpen(true)
              }}
              className="grid gap-4 sm:grid-cols-2"
            >
              <div className="space-y-1.5">
                <Label htmlFor="fin-sub-id">ID Sous-commande (suborder_id) *</Label>
                <Input
                  id="fin-sub-id"
                  value={suborderId}
                  onChange={(e) => {
                    setSuborderId(e.target.value)
                    disputeIdemKeyRef.current = null
                  }}
                  placeholder="UUID"
                  className="font-mono text-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label>Décision d'arbitrage *</Label>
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
                    <SelectItem value="release_to_seller">Libérer les fonds au vendeur</SelectItem>
                    <SelectItem value="refund_buyer">Rembourser intégralement l'acheteur</SelectItem>
                  </SelectContent>
                </UiSelect>
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="fin-dispute-note">Note interne d'arbitrage</Label>
                <Textarea
                  id="fin-dispute-note"
                  rows={2}
                  value={disputeNote}
                  onChange={(e) => setDisputeNote(e.target.value)}
                  placeholder="Preuves vérifiées, justification..."
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                <span className="text-xs text-muted-foreground">
                  Clé d'idempotence générée automatiquement par décision.
                </span>
                <Button type="submit" disabled={busyDispute}>
                  Examiner et valider la décision
                </Button>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="payout">
            <form onSubmit={handleConfirmPayout} className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="fin-payout-id">ID Retrait (payout_id) *</Label>
                <Input
                  id="fin-payout-id"
                  value={payoutId}
                  onChange={(e) => {
                    setPayoutId(e.target.value)
                    payoutIdemKeyRef.current = null
                  }}
                  placeholder="UUID"
                  className="font-mono text-xs"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="fin-payout-ref">Référence de versement *</Label>
                <Input
                  id="fin-payout-ref"
                  value={payoutRef}
                  onChange={(e) => {
                    setPayoutRef(e.target.value)
                    payoutIdemKeyRef.current = null
                  }}
                  placeholder="Ex : BANK-WIRE-2026-44"
                  className="font-mono text-xs"
                  required
                />
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={busyPayout} className="w-full gap-2">
                  {busyPayout && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirmer le retrait
                </Button>
              </div>
              <p className="text-xs text-muted-foreground sm:col-span-3">
                Clé d'idempotence générée automatiquement par versement.
              </p>
            </form>
          </TabsContent>
        </Tabs>
      </div>

      {/* Audit Logs Viewer */}
      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-soft">
        <div className="space-y-4 border-b border-border p-5">
          <div className="flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-accent" />
            <h2 className="font-display text-base font-bold text-foreground">
              Journal d'audit immuable
            </h2>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              fetchLogs(filterAction, filterResourceType, filterResourceId)
            }}
            className="grid gap-3 sm:grid-cols-4"
          >
            <Input
              placeholder="Action (ex: payout.confirm)"
              value={filterAction}
              onChange={(e) => setFilterAction(e.target.value)}
              className="text-xs"
            />
            <Input
              placeholder="Type ressource (ex: order)"
              value={filterResourceType}
              onChange={(e) => setFilterResourceType(e.target.value)}
              className="text-xs"
            />
            <Input
              placeholder="ID ressource (UUID)"
              value={filterResourceId}
              onChange={(e) => setFilterResourceId(e.target.value)}
              className="font-mono text-xs"
            />
            <Button type="submit" variant="outline" size="sm">
              Filtrer
            </Button>
          </form>
        </div>

        {loading ? (
          <div className="p-5">
            <LoadingRows rows={6} />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8">
            <EmptyState title="Aucune entrée d'audit" hint="Modifiez les filtres ou actualisez." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">ID</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Acteur</th>
                  <th className="px-4 py-3 font-medium">Ressource</th>
                  <th className="px-4 py-3 text-right font-medium">Détails</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-secondary/20">
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      #{entry.id}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(entry.created_at)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">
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
                        <Eye className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Dispute confirmation dialog */}
      <Dialog open={confirmDisputeOpen} onOpenChange={setConfirmDisputeOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Confirmer l'arbitrage séquestre</DialogTitle>
            <DialogDescription>
              Cette écriture financière est irréversible. Sous-commande:{' '}
              <span className="font-mono font-semibold text-foreground">{suborderId}</span>.
              Décision:{' '}
              <span className="font-semibold text-foreground">
                {decision === 'release_to_seller'
                  ? 'Libérer au vendeur'
                  : "Rembourser l'acheteur"}
              </span>
              .
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDisputeOpen(false)}>
              Annuler
            </Button>
            <Button disabled={busyDispute} onClick={handleExecuteDispute}>
              {busyDispute ? 'Exécution...' : 'Confirmer définitivement'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Audit Metadata dialog */}
      <Dialog open={Boolean(selectedLog)} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-mono text-base">{selectedLog?.action}</DialogTitle>
            <DialogDescription>
              Entrée #{selectedLog?.id} | {formatDate(selectedLog?.created_at)}
            </DialogDescription>
          </DialogHeader>
          <pre className="max-h-72 overflow-auto rounded-lg border border-border bg-secondary/40 p-3 font-mono text-xs text-foreground">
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
