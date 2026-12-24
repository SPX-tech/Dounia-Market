'use client'

import { useEffect, useState } from 'react'
import { BadgeCheck, Store, Search, RefreshCw, Star } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { v2Admin } from '@/lib/v2/client'
import { formatRatingFromBp } from '@/lib/v2/money'
import type { AdminSellerSummary, PendingSeller } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusBadge,
  formatDate,
  getErrorMessage,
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
import { getSellerLevelLabel } from '@/components/shop/v2-labels'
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

export default function AdminSellersPage() {
  const authStatus = useAuth((s) => s.status)

  const [pendingSellers, setPendingSellers] = useState<PendingSeller[]>([])
  const [sellers, setSellers] = useState<AdminSellerSummary[]>([])
  const [loading, setLoading] = useState(true)

  // Filters for All Sellers tab
  const [search, setSearch] = useState('')
  const [verificationFilter, setVerificationFilter] = useState('all')
  const [tierFilter, setTierFilter] = useState('all')

  // Review seller dialog
  const [reviewing, setReviewing] = useState<{
    user_id: string
    display_name: string
    business_name?: string
    tax_id_masked?: string
    tier: number
  } | null>(null)
  const [decision, setDecision] = useState<'approve' | 'reject'>('approve')
  const [tier, setTier] = useState<'1' | '2'>('1')
  const [reviewNote, setReviewNote] = useState('')
  const [savingReview, setSavingReview] = useState(false)

  const refreshAll = async (q: string, vf: string, tf: string) => {
    setLoading(true)
    const [pendingRes, allRes] = await Promise.allSettled([
      v2Admin.listPendingSellers({ limit: 100 }),
      v2Admin.listSellers({
        q: q.trim() || undefined,
        verification_status: vf !== 'all' ? vf : undefined,
        tier: tf !== 'all' ? Number(tf) : undefined,
        limit: 100,
      }),
    ])
    if (pendingRes.status === 'fulfilled') setPendingSellers(pendingRes.value.sellers ?? [])
    if (allRes.status === 'fulfilled') setSellers(allRes.value.sellers ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    const timer = setTimeout(() => {
      Promise.allSettled([
        v2Admin.listPendingSellers({ limit: 100 }),
        v2Admin.listSellers({
          q: search.trim() || undefined,
          verification_status: verificationFilter !== 'all' ? verificationFilter : undefined,
          tier: tierFilter !== 'all' ? Number(tierFilter) : undefined,
          limit: 100,
        }),
      ])
        .then(([pendingRes, allRes]) => {
          if (!active) return
          if (pendingRes.status === 'fulfilled') setPendingSellers(pendingRes.value.sellers ?? [])
          if (allRes.status === 'fulfilled') setSellers(allRes.value.sellers ?? [])
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 180)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [authStatus, search, verificationFilter, tierFilter])

  const openSellerReview = (seller: {
    user_id: string
    display_name: string
    business_name?: string
    tax_id_masked?: string
    tier: number
  }) => {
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
      const res = await v2Admin.reviewSeller(reviewing.user_id, {
        decision,
        tier: decision === 'approve' ? (tier === '2' ? 2 : 1) : undefined,
        note: reviewNote.trim() || undefined,
      })
      setPendingSellers((prev) => prev.filter((s) => s.user_id !== reviewing.user_id))
      setSellers((prev) =>
        prev.map((s) =>
          s.user_id === reviewing.user_id
            ? { ...s, tier: res.tier, verification_status: res.verification_status }
            : s,
        ),
      )
      toast.success(
        decision === 'approve'
          ? `Compte approuvé : ${getSellerLevelLabel(Number(tier))}.`
          : 'Demande de vérification refusée.',
      )
      setReviewing(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de traiter cette demande vendeur.'))
    } finally {
      setSavingReview(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vendeurs"
        subtitle="Demandes de vérification et liste des vendeurs."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshAll(search, verificationFilter, tierFilter)}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Actualiser
          </Button>
        }
      />

      <Tabs defaultValue={pendingSellers.length > 0 ? 'pending' : 'all'}>
        <TabsList className="mb-4">
          <TabsTrigger value="pending" className="gap-1.5">
            <BadgeCheck className="h-4 w-4" aria-hidden="true" />
            À vérifier ({pendingSellers.length})
          </TabsTrigger>
          <TabsTrigger value="all" className="gap-1.5">
            <Store className="h-4 w-4" aria-hidden="true" />
            Tous les vendeurs ({sellers.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          {loading ? (
            <LoadingRows rows={5} />
          ) : pendingSellers.length === 0 ? (
            <EmptyState
              title="Aucune demande en attente"
              hint="Les nouvelles demandes de vérification apparaîtront ici."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Vendeur</th>
                    <th className="px-4 py-3 font-medium">Entreprise / Ville</th>
                    <th className="px-4 py-3 font-medium">Identifiant fiscal</th>
                    <th className="px-4 py-3 font-medium">Niveau actuel</th>
                    <th className="px-4 py-3 font-medium">Mis à jour</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {pendingSellers.map((seller) => (
                    <tr key={seller.user_id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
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
                        <span className="rounded-full bg-[#F6F7F5] px-2.5 py-0.5 text-xs font-medium tabular-nums dark:bg-secondary">
                          {getSellerLevelLabel(seller.tier)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(seller.updated_at)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" onClick={() => openSellerReview(seller)}>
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

        <TabsContent value="all" className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative max-w-md flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                placeholder="Nom, boutique, ville, email ou téléphone..."
                value={search}
                onChange={(e) => {
                  setLoading(true)
                  setSearch(e.target.value)
                }}
                className="rounded-xl bg-[#F6F7F5] pl-9 dark:bg-secondary/60"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <UiSelect
                value={verificationFilter}
                onValueChange={(v) => {
                  setLoading(true)
                  setVerificationFilter(v)
                }}
              >
                <SelectTrigger className="w-44 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toutes les vérifications</SelectItem>
                  <SelectItem value="unverified">Non vérifiés</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="verified">Vérifiés</SelectItem>
                  <SelectItem value="rejected">Rejetés</SelectItem>
                  <SelectItem value="suspended">Suspendus</SelectItem>
                </SelectContent>
              </UiSelect>

              <UiSelect
                value={tierFilter}
                onValueChange={(v) => {
                  setLoading(true)
                  setTierFilter(v)
                }}
              >
                <SelectTrigger className="w-36 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les niveaux</SelectItem>
                  <SelectItem value="0">Particulier</SelectItem>
                  <SelectItem value="1">Vendeur vérifié</SelectItem>
                  <SelectItem value="2">Entreprise vérifiée</SelectItem>
                </SelectContent>
              </UiSelect>
            </div>
          </div>

          {loading ? (
            <LoadingRows rows={6} />
          ) : sellers.length === 0 ? (
            <EmptyState
              title="Aucun vendeur trouvé"
              hint="Aucun profil vendeur ne correspond aux filtres sélectionnés."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Vendeur</th>
                    <th className="px-4 py-3 font-medium">Ville</th>
                    <th className="px-4 py-3 font-medium">Niveau</th>
                    <th className="px-4 py-3 font-medium">Vérification</th>
                    <th className="px-4 py-3 font-medium">Annonces</th>
                    <th className="px-4 py-3 font-medium">Note</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {sellers.map((s) => (
                    <tr key={s.user_id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{s.display_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {s.business_name || s.email || s.phone || '-'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {s.city || '-'} ({s.country_code})
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-[#F6F7F5] px-2.5 py-0.5 text-xs font-medium tabular-nums dark:bg-secondary">
                          {getSellerLevelLabel(s.tier)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={s.verification_status} />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums text-foreground">
                        {s.active_listings_count} / {s.total_listings_count}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {s.rating_count > 0 ? (
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums text-foreground">
                            <Star className="h-3.5 w-3.5 text-[#C9872B]" aria-hidden="true" />
                            {formatRatingFromBp(s.rating_avg_bp)}
                            <span className="text-muted-foreground">({s.rating_count})</span>
                          </span>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant="outline" onClick={() => openSellerReview(s)}>
                          Réviser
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
            <DialogTitle className="font-sans">Examiner le dossier vendeur</DialogTitle>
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
                  <SelectItem value="reject">Refuser (garde le niveau actuel)</SelectItem>
                </SelectContent>
              </UiSelect>
            </div>
            {decision === 'approve' && (
              <div className="space-y-1.5">
                <Label>Niveau accordé</Label>
                <UiSelect value={tier} onValueChange={(v) => setTier(v === '2' ? '2' : '1')}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Vendeur vérifié</SelectItem>
                    <SelectItem value="2">Entreprise vérifiée</SelectItem>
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
    </div>
  )
}
