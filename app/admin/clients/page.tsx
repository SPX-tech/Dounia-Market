'use client'

import { useEffect, useState } from 'react'
import { Search, Shield, Eye, RefreshCw, Loader2, Store, ShoppingBag, Package } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { getSellerLevelLabel } from '@/components/shop/v2-labels'
import { v2Admin } from '@/lib/v2/client'
import type { AdminUserDetail, UserRole, UserSummary } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  RoleBadge,
  StatusBadge,
  formatDate,
  getAuditActionLabel,
  formatMoney,
  getErrorMessage,
  getInitials,
  shortId,
} from '@/components/admin/admin-kit'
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
import { Textarea } from '@/components/ui/textarea'

const STATUS_FILTERS = [
  { id: 'all', label: 'Tous' },
  { id: 'active', label: 'Actifs' },
  { id: 'suspended', label: 'Suspendus' },
  { id: 'banned', label: 'Bannis' },
  { id: 'deleted', label: 'Supprimés' },
] as const

const ALL_ROLES: { id: UserRole; label: string; desc: string }[] = [
  { id: 'buyer', label: 'Acheteur', desc: 'Rôle de base obligatoire sur tout compte' },
  { id: 'seller', label: 'Vendeur', desc: 'Accès espace vendeur, boutiques et annonces' },
  { id: 'admin', label: 'Administrateur', desc: 'Annonces, vendeurs, paiements, litiges et retraits' },
  { id: 'super_admin', label: 'Direction (Super Admin)', desc: 'Gestion complète incluant les rôles' },
]

export default function AdminClients() {
  const authStatus = useAuth((s) => s.status)
  const currentUser = useAuth((s) => s.user)
  const isSuperAdmin = Boolean(currentUser?.roles?.includes('super_admin'))

  const [rows, setRows] = useState<UserSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  // Status moderation dialog
  const [moderating, setModerating] = useState<UserSummary | null>(null)
  const [nextStatus, setNextStatus] = useState<'active' | 'suspended' | 'banned'>('active')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

  // User 360 detail dialog
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detail, setDetail] = useState<AdminUserDetail | null>(null)

  // Role editor (super_admin only)
  const [rolesDraft, setRolesDraft] = useState<string[]>([])
  const [rolesReason, setRolesReason] = useState('')
  const [savingRoles, setSavingRoles] = useState(false)

  const loadUsers = async (q: string, st: string) => {
    setLoading(true)
    setError(false)
    try {
      const res = await v2Admin.listUsers({
        q: q.trim() || undefined,
        status: st !== 'all' ? st : undefined,
        limit: 100,
      })
      setRows(res.users ?? [])
    } catch (err) {
      setError(true)
      toast.error(getErrorMessage(err, 'Impossible de charger les clients.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    const timer = setTimeout(() => {
      v2Admin
        .listUsers({
          q: search.trim() || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          limit: 100,
        })
        .then((res) => {
          if (active) {
            setRows(res.users ?? [])
            setError(false)
          }
        })
        .catch(() => {
          if (active) setError(true)
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 200)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [authStatus, search, statusFilter])

  const openDetail = async (userId: string) => {
    setDetailOpen(true)
    setDetailLoading(true)
    setDetail(null)
    setRolesReason('')
    try {
      const data = await v2Admin.getUserDetail(userId)
      setDetail(data)
      setRolesDraft(data.user.roles?.length ? [...data.user.roles] : ['buyer'])
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de charger la fiche 360.'))
      setDetailOpen(false)
    } finally {
      setDetailLoading(false)
    }
  }

  const openModerate = (user: UserSummary) => {
    setModerating(user)
    setNextStatus(
      user.status === 'suspended' ? 'suspended' : user.status === 'banned' ? 'banned' : 'active',
    )
    setReason('')
  }

  const handleSaveStatus = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!moderating) return
    setSaving(true)
    try {
      const updated = await v2Admin.updateUserStatus(moderating.id, {
        status: nextStatus,
        reason: reason.trim() || undefined,
      })
      setRows((prev) => prev.map((u) => (u.id === moderating.id ? updated : u)))
      if (detail?.user.id === updated.id) {
        setDetail((prev) => (prev ? { ...prev, user: updated } : prev))
      }
      toast.success('Statut du compte mis à jour.')
      setModerating(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de modifier le statut.'))
    } finally {
      setSaving(false)
    }
  }

  const toggleRole = (role: UserRole) => {
    if (role === 'buyer') return
    setRolesDraft((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    )
  }

  const handleSaveRoles = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!detail) return
    setSavingRoles(true)
    try {
      const payloadRoles = rolesDraft.includes('buyer') ? rolesDraft : ['buyer', ...rolesDraft]
      const updated = await v2Admin.updateUserRoles(detail.user.id, {
        roles: payloadRoles as UserRole[],
        reason: rolesReason.trim() || undefined,
      })
      setRows((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
      setDetail((prev) => (prev ? { ...prev, user: updated } : prev))
      setRolesDraft(updated.roles ?? ['buyer'])
      setRolesReason('')
      toast.success('Rôles mis à jour.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de modifier les rôles.'))
    } finally {
      setSavingRoles(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        subtitle="Annuaire des comptes acheteurs et vendeurs, fiches 360, modération et gestion des rôles."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadUsers(search, statusFilter)}
            disabled={loading}
            className="gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Actualiser
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            placeholder="Rechercher par nom, email ou téléphone..."
            value={search}
            onChange={(e) => {
              setLoading(true)
              setSearch(e.target.value)
            }}
            className="rounded-xl bg-[#F6F7F5] pl-9 dark:bg-secondary/60"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((tab) => (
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
      </div>

      {loading ? (
        <LoadingRows rows={8} />
      ) : error ? (
        <EmptyState title="Données indisponibles" hint="Réessayez dans quelques instants." />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Aucun client trouvé"
          hint="Aucun compte ne correspond aux filtres sélectionnés."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
              <tr>
                <th className="px-4 py-3 font-medium">Compte</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Rôles</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Inscription</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {rows.map((u) => (
                <tr key={u.id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F6F7F5] text-[11px] font-semibold text-foreground dark:bg-secondary">
                        {getInitials(u.display_name, 'C')}
                      </span>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openDetail(u.id)}
                          className="truncate font-medium text-foreground hover:text-accent hover:underline"
                        >
                          {u.display_name}
                        </button>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {shortId(u.id, 10)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    <p>{u.email || '-'}</p>
                    {u.phone && <p className="font-mono">{u.phone}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(u.roles ?? ['buyer']).map((role) => (
                        <RoleBadge key={role} role={role} />
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell whitespace-nowrap">
                    {formatDate(u.created_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 gap-1.5 text-xs"
                        onClick={() => openDetail(u.id)}
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Fiche
                      </Button>
                      {u.status !== 'deleted' && (
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 gap-1.5 text-xs"
                          onClick={() => openModerate(u)}
                        >
                          <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                          Statut
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Client 360 Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={(o) => !o && setDetailOpen(false)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-sans text-lg font-semibold">
              {detail ? detail.user.display_name : 'Chargement de la fiche...'}
            </DialogTitle>
            <DialogDescription>
              {detail
                ? `${detail.user.email || detail.user.phone || 'Sans contact'} | ID ${detail.user.id}`
                : 'Récupération du profil 360...'}
            </DialogDescription>
          </DialogHeader>

          {detailLoading || !detail ? (
            <LoadingRows rows={5} />
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F6F7F5] p-4 dark:bg-secondary/50">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={detail.user.status} />
                  {(detail.user.roles ?? ['buyer']).map((r) => (
                    <RoleBadge key={r} role={r} />
                  ))}
                </div>
                {detail.user.status !== 'deleted' && (
                  <Button size="sm" variant="outline" onClick={() => openModerate(detail.user)}>
                    Modifier le statut
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {[
                  { label: 'Commandes passées', value: detail.buyer_orders_count },
                  { label: 'Ventes (sous-cmd)', value: detail.seller_suborders_count },
                  { label: 'Annonces', value: detail.listings_count },
                  { label: 'Sessions actives', value: detail.active_sessions_count },
                  { label: 'Signalements faits', value: detail.reports_filed_count },
                  { label: 'Signalements reçus', value: detail.reports_against_count },
                ].map((m) => (
                  <div key={m.label} className="rounded-xl bg-[#F6F7F5] p-3 dark:bg-secondary/40">
                    <p className="text-[11px] text-muted-foreground">{m.label}</p>
                    <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{m.value}</p>
                  </div>
                ))}
              </div>

              {detail.seller_profile && (
                <section className="rounded-2xl border border-border p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Store className="h-4 w-4 text-accent" aria-hidden="true" />
                      <h3 className="text-sm font-semibold">Profil vendeur</h3>
                    </div>
                    <StatusBadge status={detail.seller_profile.verification_status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {getSellerLevelLabel(detail.seller_profile.tier)} | {detail.seller_profile.business_name || 'Compte personnel'} |{' '}
                    {detail.seller_profile.city || '-'} ({detail.seller_profile.country_code})
                  </p>
                  {detail.stores && detail.stores.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {detail.stores.map((st) => (
                        <span
                          key={st.id}
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#F6F7F5] px-2.5 py-1 text-xs dark:bg-secondary"
                        >
                          <Package className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                          {st.name}
                        </span>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {detail.recent_orders && detail.recent_orders.length > 0 && (
                <section className="space-y-2">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="h-4 w-4 text-accent" aria-hidden="true" />
                    <h3 className="text-sm font-semibold">Dernières commandes</h3>
                  </div>
                  <div className="divide-y divide-border/70 rounded-2xl border border-border">
                    {detail.recent_orders.map((ord) => (
                      <div key={ord.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                        <div>
                          <p className="font-mono font-medium text-foreground">{ord.reference}</p>
                          <p className="text-muted-foreground">{formatDate(ord.created_at)}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <StatusBadge status={ord.status} />
                          <span className="font-mono font-semibold tabular-nums">
                            {formatMoney(ord.total_minor, ord.currency)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {isSuperAdmin && detail.user.status !== 'deleted' && (
                <form onSubmit={handleSaveRoles} className="space-y-3 rounded-2xl border border-border p-4">
                  <div>
                    <h3 className="text-sm font-semibold">Gestion des rôles (Direction)</h3>
                    <p className="text-xs text-muted-foreground">
                      Toute modification est tracée dans le journal d'audit.
                    </p>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ALL_ROLES.map((r) => {
                      const checked = r.id === 'buyer' || rolesDraft.includes(r.id)
                      const lockSelfSuperAdmin =
                        r.id === 'super_admin' && detail.user.id === currentUser?.id
                      return (
                        <label
                          key={r.id}
                          className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-[#F6F7F5] p-3 text-xs dark:bg-secondary/50"
                        >
                          <Checkbox
                            checked={checked}
                            disabled={r.id === 'buyer' || lockSelfSuperAdmin}
                            onCheckedChange={() => toggleRole(r.id)}
                          />
                          <span>
                            <span className="block font-semibold text-foreground">{r.label}</span>
                            <span className="block text-[11px] text-muted-foreground">{r.desc}</span>
                          </span>
                        </label>
                      )
                    })}
                  </div>
                  <Input
                    value={rolesReason}
                    onChange={(e) => setRolesReason(e.target.value)}
                    placeholder="Motif interne (optionnel)..."
                    className="text-xs"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={savingRoles} className="gap-1.5">
                      {savingRoles && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                      Enregistrer les rôles
                    </Button>
                  </div>
                </form>
              )}

              {detail.recent_audit_logs && detail.recent_audit_logs.length > 0 && (
                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">Décisions sur ce compte</h3>
                  <div className="divide-y divide-border/70 rounded-2xl border border-border text-xs">
                    {detail.recent_audit_logs.map((entry) => (
                      <div key={entry.id} className="flex items-center justify-between gap-2 px-4 py-2.5">
                        <span className="font-medium">{getAuditActionLabel(entry.action)}</span>
                        <span className="text-muted-foreground">{formatDate(entry.created_at)}</span>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Moderate Status Dialog */}
      <Dialog open={Boolean(moderating)} onOpenChange={(open) => !open && setModerating(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans">Modérer le compte</DialogTitle>
            <DialogDescription>
              Compte: <span className="font-semibold text-foreground">{moderating?.display_name}</span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveStatus} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Nouveau statut</Label>
              <UiSelect
                value={nextStatus}
                onValueChange={(v) => setNextStatus(v as 'active' | 'suspended' | 'banned')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Actif</SelectItem>
                  <SelectItem value="suspended">Suspendu</SelectItem>
                  <SelectItem value="banned">Banni</SelectItem>
                </SelectContent>
              </UiSelect>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mod-user-reason">Motif (optionnel)</Label>
              <Textarea
                id="mod-user-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Justification interne de la décision..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModerating(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Enregistrement...' : 'Appliquer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
