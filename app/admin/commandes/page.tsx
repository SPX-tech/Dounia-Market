'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search, CreditCard, Scale, Banknote, ArrowRight, Loader2, Info } from '@/components/icons'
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

export default function AdminOrders() {
  const router = useRouter()
  const authStatus = useAuth((s) => s.status)

  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)

  const [lookupId, setLookupId] = useState('')

  // Manual payment confirmation
  const [orderId, setOrderId] = useState('')
  const [payRef, setPayRef] = useState('')
  const payIdemKeyRef = useRef<string | null>(null)
  const [confirmingPay, setConfirmingPay] = useState(false)

  // Dispute arbitration
  const [suborderId, setSuborderId] = useState('')
  const [decision, setDecision] = useState<DisputeDecision>('release_to_seller')
  const [disputeNote, setDisputeNote] = useState('')
  const disputeIdemKeyRef = useRef<string | null>(null)
  const [resolving, setResolving] = useState(false)

  // Manual payout confirmation
  const [payoutId, setPayoutId] = useState('')
  const [payoutRef, setPayoutRef] = useState('')
  const payoutIdemKeyRef = useRef<string | null>(null)
  const [confirmingPayout, setConfirmingPayout] = useState(false)

  const reload = async () => {
    setLoading(true)
    const [dashRes, logRes] = await Promise.allSettled([
      v2Admin.dashboard(),
      v2Admin.listAuditLogs({ limit: 25 }),
    ])
    if (dashRes.status === 'fulfilled') setStats(dashRes.value)
    if (logRes.status === 'fulfilled') setLogs(logRes.value.audit_logs ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    Promise.allSettled([v2Admin.dashboard(), v2Admin.listAuditLogs({ limit: 25 })])
      .then(([dashRes, logRes]) => {
        if (!active) return
        if (dashRes.status === 'fulfilled') setStats(dashRes.value)
        if (logRes.status === 'fulfilled') setLogs(logRes.value.audit_logs ?? [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authStatus])

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault()
    const target = lookupId.trim()
    if (!target) return
    router.push(`/admin/commandes/${encodeURIComponent(target)}`)
  }

  const handleConfirmPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!orderId.trim() || !payRef.trim()) {
      toast.error("Renseignez l'identifiant de commande et la référence de paiement.")
      return
    }
    if (!payIdemKeyRef.current) payIdemKeyRef.current = createIdempotencyKey()
    const key = payIdemKeyRef.current
    setConfirmingPay(true)
    try {
      const res = await v2Admin.confirmOrderPayment(
        orderId.trim(),
        { provider_ref: payRef.trim(), idempotency_key: key },
        key,
      )
      toast.success(`Paiement confirmé (${res.action}).`)
      setOrderId('')
      setPayRef('')
      payIdemKeyRef.current = null
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de confirmer ce paiement.'))
    } finally {
      setConfirmingPay(false)
    }
  }

  const handleResolveDispute = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!suborderId.trim()) {
      toast.error("Renseignez l'identifiant de la sous-commande en litige.")
      return
    }
    if (!disputeIdemKeyRef.current) disputeIdemKeyRef.current = createIdempotencyKey()
    const key = disputeIdemKeyRef.current
    setResolving(true)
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
      toast.success(`Litige arbitré (${res.action}).`)
      setSuborderId('')
      setDisputeNote('')
      disputeIdemKeyRef.current = null
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err, "Impossible d'arbitrer ce litige."))
    } finally {
      setResolving(false)
    }
  }

  const handleConfirmPayout = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payoutId.trim() || !payoutRef.trim()) {
      toast.error("Renseignez l'identifiant du retrait et la référence bancaire/Mobile Money.")
      return
    }
    if (!payoutIdemKeyRef.current) payoutIdemKeyRef.current = createIdempotencyKey()
    const key = payoutIdemKeyRef.current
    setConfirmingPayout(true)
    try {
      const res = await v2Admin.confirmPayout(
        payoutId.trim(),
        { provider_ref: payoutRef.trim(), idempotency_key: key },
        key,
      )
      toast.success(`Retrait confirmé (${res.action}).`)
      setPayoutId('')
      setPayoutRef('')
      payoutIdemKeyRef.current = null
      await reload()
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de confirmer ce retrait.'))
    } finally {
      setConfirmingPayout(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Commandes et opérations manuelles"
        subtitle="Confirmez les paiements hors ligne, arbitrez les litiges séquestre et validez les retraits vendeurs."
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/finances">Ouvrir Finances & Audit</Link>
          </Button>
        }
      />

      <div className="flex items-start gap-3 rounded-xl border border-border bg-secondary/30 p-4 text-xs text-muted-foreground">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <p>
          L'API v2 expose des endpoints d'action admin ciblés par identifiant (commande, sous-commande, retrait) et le journal d'audit complet. Saisissez un identifiant exact ci-dessous pour exécuter ou contrôler une opération idempotente.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Paiements manuels en attente"
          value={stats?.pending_manual_payments_count ?? '-'}
          icon={<CreditCard className="h-5 w-5" />}
        />
        <StatCard
          label="Litiges séquestre ouverts"
          value={stats?.disputed_escrows_count ?? '-'}
          icon={<Scale className="h-5 w-5" />}
        />
        <StatCard
          label="Retraits manuels en attente"
          value={stats?.pending_manual_payouts_count ?? '-'}
          icon={<Banknote className="h-5 w-5" />}
        />
      </div>

      {/* Quick ID lookup */}
      <form
        onSubmit={handleLookup}
        className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-soft sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={lookupId}
            onChange={(e) => setLookupId(e.target.value)}
            placeholder="Ouvrir une fiche commande par UUID (order_id)..."
            className="pl-9 font-mono text-xs"
          />
        </div>
        <Button type="submit" size="sm" disabled={!lookupId.trim()} className="gap-1.5">
          Consulter
          <ArrowRight className="h-3.5 w-3.5" />
        </Button>
      </form>

      {/* Three action cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        <form
          onSubmit={handleConfirmPayment}
          className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft"
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
              <CreditCard className="h-4 w-4" />
            </span>
            <h2 className="font-display text-sm font-bold text-foreground">
              Confirmer un paiement manuel
            </h2>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-order-id" className="text-xs">
              ID Commande (order_id)
            </Label>
            <Input
              id="pay-order-id"
              value={orderId}
              onChange={(e) => {
                setOrderId(e.target.value)
                payIdemKeyRef.current = null
              }}
              placeholder="UUID de la commande"
              className="font-mono text-xs"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pay-ref" className="text-xs">
              Référence prestataire (reçu Mobile Money / banque)
            </Label>
            <Input
              id="pay-ref"
              value={payRef}
              onChange={(e) => {
                setPayRef(e.target.value)
                payIdemKeyRef.current = null
              }}
              placeholder="Ex : MM-TXN-2026-9812"
              className="font-mono text-xs"
              required
            />
          </div>
          <Button type="submit" size="sm" disabled={confirmingPay} className="w-full">
            {confirmingPay ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : null}
            Confirmer le paiement
          </Button>
        </form>

        <form
          onSubmit={handleResolveDispute}
          className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft"
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-300">
              <Scale className="h-4 w-4" />
            </span>
            <h2 className="font-display text-sm font-bold text-foreground">
              Arbitrer un litige séquestre
            </h2>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="disp-sub-id" className="text-xs">
              ID Sous-commande (suborder_id)
            </Label>
            <Input
              id="disp-sub-id"
              value={suborderId}
              onChange={(e) => {
                setSuborderId(e.target.value)
                disputeIdemKeyRef.current = null
              }}
              placeholder="UUID de la sous-commande"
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
            <Label htmlFor="disp-note" className="text-xs">
              Note de décision (optionnel)
            </Label>
            <Textarea
              id="disp-note"
              rows={2}
              value={disputeNote}
              onChange={(e) => setDisputeNote(e.target.value)}
              placeholder="Motif vérifié de l'arbitrage..."
              className="text-xs"
            />
          </div>
          <Button type="submit" size="sm" disabled={resolving} className="w-full">
            {resolving ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : null}
            Appliquer la décision
          </Button>
        </form>

        <form
          onSubmit={handleConfirmPayout}
          className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-soft"
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-accent/20 bg-accent/10 text-accent">
              <Banknote className="h-4 w-4" />
            </span>
            <h2 className="font-display text-sm font-bold text-foreground">
              Confirmer un retrait manuel
            </h2>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payout-id" className="text-xs">
              ID Retrait (payout_id)
            </Label>
            <Input
              id="payout-id"
              value={payoutId}
              onChange={(e) => {
                setPayoutId(e.target.value)
                payoutIdemKeyRef.current = null
              }}
              placeholder="UUID du retrait"
              className="font-mono text-xs"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="payout-ref" className="text-xs">
              Référence de versement prestataire
            </Label>
            <Input
              id="payout-ref"
              value={payoutRef}
              onChange={(e) => {
                setPayoutRef(e.target.value)
                payoutIdemKeyRef.current = null
              }}
              placeholder="Ex : PAYOUT-AM-2026-104"
              className="font-mono text-xs"
              required
            />
          </div>
          <Button type="submit" size="sm" disabled={confirmingPayout} className="w-full">
            {confirmingPayout ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : null}
            Confirmer le retrait
          </Button>
        </form>
      </div>

      {/* Audit history */}
      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-soft">
        <div className="border-b border-border p-5">
          <h2 className="font-display text-base font-bold text-foreground">
            Historique récent des opérations admin
          </h2>
        </div>
        {loading ? (
          <div className="p-5">
            <LoadingRows rows={5} />
          </div>
        ) : logs.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Aucune opération enregistrée"
              hint="Les actions confirmées apparaîtront dans le journal d'audit."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Action</th>
                  <th className="px-4 py-3 font-medium">Ressource</th>
                  <th className="px-4 py-3 font-medium">Acteur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-secondary/20">
                    <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                      {formatDate(entry.created_at)}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">
                      {entry.action}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {entry.resource_type}
                      {entry.resource_id ? `: ${shortId(entry.resource_id, 12)}` : ''}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {entry.actor_role || 'system'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
