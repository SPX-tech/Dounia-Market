'use client'

import { useEffect, useState } from 'react'
import { BadgeCheck, ShieldAlert, RefreshCw } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { v2Admin } from '@/lib/v2/client'
import type {
  AdminReport,
  PendingSeller,
  ReportStatus,
  ReportTargetType,
} from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusBadge,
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

export default function AdminTeamAndTrustPage() {
  const authStatus = useAuth((s) => s.status)

  const [pendingSellers, setPendingSellers] = useState<PendingSeller[]>([])
  const [reports, setReports] = useState<AdminReport[]>([])
  const [loading, setLoading] = useState(true)

  // Report filters
  const [reportStatus, setReportStatus] = useState<string>('open')
  const [reportTargetType, setReportTargetType] = useState<string>('all')

  // Review seller dialog
  const [reviewing, setReviewing] = useState<PendingSeller | null>(null)
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve')
  const [tier, setTier] = useState<'1' | '2'>('1')
  const [reviewNote, setReviewNote] = useState('')
  const [savingReview, setSavingReview] = useState(false)

  // Resolve report dialog
  const [resolving, setResolving] = useState<AdminReport | null>(null)
  const [nextReportStatus, setNextReportStatus] = useState<'reviewing' | 'resolved' | 'dismissed'>(
    'resolved',
  )
  const [resolutionNote, setResolutionNote] = useState('')
  const [savingReport, setSavingReport] = useState(false)

  const refreshAll = async (stFilter: string, typeFilter: string) => {
    setLoading(true)
    const [sellersRes, reportsRes] = await Promise.allSettled([
      v2Admin.listPendingSellers({ limit: 100 }),
      v2Admin.listReports({
        status: stFilter !== 'all' ? (stFilter as ReportStatus) : undefined,
        target_type: typeFilter !== 'all' ? (typeFilter as ReportTargetType) : undefined,
        limit: 100,
      }),
    ])
    if (sellersRes.status === 'fulfilled') setPendingSellers(sellersRes.value.sellers ?? [])
    if (reportsRes.status === 'fulfilled') setReports(reportsRes.value.reports ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    Promise.allSettled([
      v2Admin.listPendingSellers({ limit: 100 }),
      v2Admin.listReports({
        status: reportStatus !== 'all' ? (reportStatus as ReportStatus) : undefined,
        target_type:
          reportTargetType !== 'all' ? (reportTargetType as ReportTargetType) : undefined,
        limit: 100,
      }),
    ])
      .then(([sellersRes, reportsRes]) => {
        if (!active) return
        if (sellersRes.status === 'fulfilled') setPendingSellers(sellersRes.value.sellers ?? [])
        if (reportsRes.status === 'fulfilled') setReports(reportsRes.value.reports ?? [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authStatus, reportStatus, reportTargetType])

  const openSellerReview = (seller: PendingSeller) => {
    setReviewing(seller)
    setDecision('approve')
    setTier(seller.tax_id_masked ? '2' : '1')
    setReviewNote('')
  }

  const handleReviewSeller = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reviewing) return
    setSavingReview(true)
    try {
      await v2Admin.reviewSeller(reviewing.user_id, {
        decision,
        tier: decision === 'approve' ? (tier === '2' ? 2 : 1) : undefined,
        note: reviewNote.trim() || undefined,
      })
      setPendingSellers((prev) => prev.filter((s) => s.user_id !== reviewing.user_id))
      toast.success(
        decision === 'approve'
          ? `Vendeur approuvé au Palier ${tier}.`
          : 'Demande de vérification refusée.',
      )
      setReviewing(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de traiter cette demande vendeur.'))
    } finally {
      setSavingReview(false)
    }
  }

  const openResolveReport = (report: AdminReport) => {
    setResolving(report)
    setNextReportStatus('resolved')
    setResolutionNote(report.resolution_note || '')
  }

  const handleResolveReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!resolving) return
    setSavingReport(true)
    try {
      const updated = await v2Admin.resolveReport(resolving.id, {
        status: nextReportStatus,
        resolution_note: resolutionNote.trim() || undefined,
      })
      setReports((prev) =>
        reportStatus !== 'all' && updated.status !== reportStatus
          ? prev.filter((r) => r.id !== resolving.id)
          : prev.map((r) => (r.id === resolving.id ? updated : r)),
      )
      toast.success('Signalement mis à jour.')
      setResolving(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de traiter ce signalement.'))
    } finally {
      setSavingReport(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendeurs et signalements"
        subtitle="Validez les demandes de passage de palier vendeur (KYC) et traitez les signalements utilisateurs."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshAll(reportStatus, reportTargetType)}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualiser
          </Button>
        }
      />

      <Tabs defaultValue="sellers">
        <TabsList className="mb-4">
          <TabsTrigger value="sellers" className="gap-1.5">
            <BadgeCheck className="h-4 w-4" />
            Vendeurs en attente ({pendingSellers.length})
          </TabsTrigger>
          <TabsTrigger value="reports" className="gap-1.5">
            <ShieldAlert className="h-4 w-4" />
            Signalements ({reports.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sellers">
          {loading ? (
            <LoadingRows rows={5} />
          ) : pendingSellers.length === 0 ? (
            <EmptyState
              title="Aucune demande en attente"
              hint="Toutes les demandes de vérification vendeur ont été traitées."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Vendeur</th>
                    <th className="px-4 py-3 font-medium">Entreprise / Localisation</th>
                    <th className="px-4 py-3 font-medium">Identifiant fiscal</th>
                    <th className="px-4 py-3 font-medium">Palier actuel</th>
                    <th className="px-4 py-3 font-medium">Mis à jour</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {pendingSellers.map((seller) => (
                    <tr key={seller.user_id} className="hover:bg-secondary/20">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{seller.display_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {seller.email || seller.phone || '-'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <p className="font-medium text-foreground">{seller.business_name || '-'}</p>
                        <p className="text-muted-foreground">
                          {seller.city || '-'} ({seller.country_code})
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                        {seller.tax_id_masked || '-'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md border border-border bg-secondary/40 px-2 py-0.5 text-xs font-semibold tabular-nums">
                          Palier {seller.tier}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {formatDate(seller.updated_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => openSellerReview(seller)}>
                          Examiner
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <UiSelect
              value={reportStatus}
              onValueChange={(v) => {
                setLoading(true)
                setReportStatus(v)
              }}
            >
              <SelectTrigger className="w-44 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous statuts</SelectItem>
                <SelectItem value="open">Ouverts</SelectItem>
                <SelectItem value="reviewing">En cours</SelectItem>
                <SelectItem value="resolved">Résolus</SelectItem>
                <SelectItem value="dismissed">Classés</SelectItem>
              </SelectContent>
            </UiSelect>

            <UiSelect
              value={reportTargetType}
              onValueChange={(v) => {
                setLoading(true)
                setReportTargetType(v)
              }}
            >
              <SelectTrigger className="w-44 bg-card">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Toutes cibles</SelectItem>
                <SelectItem value="listing">Annonces</SelectItem>
                <SelectItem value="user">Utilisateurs</SelectItem>
                <SelectItem value="message">Messages</SelectItem>
              </SelectContent>
            </UiSelect>
          </div>

          {loading ? (
            <LoadingRows rows={5} />
          ) : reports.length === 0 ? (
            <EmptyState
              title="Aucun signalement"
              hint="Aucun signalement ne correspond aux filtres actifs."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Cible</th>
                    <th className="px-4 py-3 font-medium">Motif</th>
                    <th className="px-4 py-3 font-medium">Détails</th>
                    <th className="px-4 py-3 font-medium">Statut</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reports.map((report) => (
                    <tr key={report.id} className="hover:bg-secondary/20">
                      <td className="px-4 py-3">
                        <p className="text-xs font-semibold uppercase text-foreground">
                          {report.target_type}
                        </p>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {shortId(report.target_id, 12)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-foreground">
                        {report.reason}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-xs text-muted-foreground">
                        <p className="line-clamp-2">{report.details || '-'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={report.status} />
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(report.created_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openResolveReport(report)}
                        >
                          Traiter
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

      {/* Review Seller Dialog */}
      <Dialog open={Boolean(reviewing)} onOpenChange={(open) => !open && setReviewing(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Examiner la demande vendeur</DialogTitle>
            <DialogDescription>
              {reviewing?.display_name} ({reviewing?.business_name || 'Compte personnel'})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReviewSeller} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Décision</Label>
              <UiSelect
                value={decision}
                onValueChange={(v) => setDecision(v === 'reject' ? 'reject' : 'approve')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="approve">Approuver</SelectItem>
                  <SelectItem value="reject">Refuser</SelectItem>
                </SelectContent>
              </UiSelect>
            </div>
            {decision === 'approve' && (
              <div className="space-y-1.5">
                <Label>Palier accordé</Label>
                <UiSelect value={tier} onValueChange={(v) => setTier(v === '2' ? '2' : '1')}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Palier 1 - Vendeur vérifié</SelectItem>
                    <SelectItem value="2">Palier 2 - Entreprise certifiée</SelectItem>
                  </SelectContent>
                </UiSelect>
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="review-seller-note">Note de révision (optionnel)</Label>
              <Textarea
                id="review-seller-note"
                rows={3}
                value={reviewNote}
                onChange={(e) => setReviewNote(e.target.value)}
                placeholder="Observations conformité..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReviewing(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={savingReview}>
                {savingReview ? 'Validation...' : 'Enregistrer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Resolve Report Dialog */}
      <Dialog open={Boolean(resolving)} onOpenChange={(open) => !open && setResolving(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Traiter le signalement</DialogTitle>
            <DialogDescription>
              Cible: {resolving?.target_type} ({resolving?.target_id})
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResolveReport} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Statut de résolution</Label>
              <UiSelect
                value={nextReportStatus}
                onValueChange={(v) =>
                  setNextReportStatus(v as 'reviewing' | 'resolved' | 'dismissed')
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reviewing">En cours d'analyse</SelectItem>
                  <SelectItem value="resolved">Résolu</SelectItem>
                  <SelectItem value="dismissed">Classé sans suite</SelectItem>
                </SelectContent>
              </UiSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="resolve-report-note">Note de clôture</Label>
              <Textarea
                id="resolve-report-note"
                rows={3}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Actions prises ou justification..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setResolving(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={savingReport}>
                {savingReport ? 'Enregistrement...' : 'Appliquer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
