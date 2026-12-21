'use client'

import { useEffect, useState } from 'react'
import { Search, Shield } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { v2Admin } from '@/lib/v2/client'
import type { UserSummary } from '@/lib/v2/types'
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
] as const

export default function AdminClients() {
  const authStatus = useAuth((s) => s.status)

  const [rows, setRows] = useState<UserSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const [moderating, setModerating] = useState<UserSummary | null>(null)
  const [nextStatus, setNextStatus] = useState<'active' | 'suspended' | 'banned'>('active')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)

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
      toast.error(getErrorMessage(err, 'Impossible de charger les utilisateurs.'))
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

  const openModerate = (user: UserSummary) => {
    setModerating(user)
    setNextStatus(
      user.status === 'suspended'
        ? 'suspended'
        : user.status === 'banned'
          ? 'banned'
          : 'active',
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
      toast.success('Statut utilisateur mis à jour.')
      setModerating(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de modifier le statut.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Utilisateurs"
        subtitle="Consultez les comptes acheteurs, vendeurs et modérez les statuts d'accès."
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadUsers(search, statusFilter)}
            disabled={loading}
          >
            Actualiser
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom, email ou téléphone..."
            value={search}
            onChange={(e) => {
              setLoading(true)
              setSearch(e.target.value)
            }}
            className="bg-card pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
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
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === tab.id
                  ? 'bg-primary font-semibold text-primary-foreground'
                  : 'border border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground'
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
          title="Aucun utilisateur"
          hint="Aucun compte ne correspond aux filtres sélectionnés."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Nom</th>
                <th className="px-4 py-3 font-medium">Contact</th>
                <th className="px-4 py-3 font-medium">Rôles</th>
                <th className="px-4 py-3 font-medium">Statut</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">Inscrit le</th>
                <th className="px-4 py-3 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((u) => (
                <tr key={u.id} className="hover:bg-secondary/20">
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{u.display_name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{u.id}</p>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    <p>{u.email || '-'}</p>
                    {u.phone && <p>{u.phone}</p>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {(u.roles ?? ['buyer']).map((role) => (
                        <span
                          key={role}
                          className="rounded-md border border-border bg-secondary/40 px-2 py-0.5 text-[10px] font-semibold uppercase text-foreground"
                        >
                          {role}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.status} />
                  </td>
                  <td className="hidden px-4 py-3 text-xs text-muted-foreground md:table-cell">
                    {formatDate(u.created_at)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => openModerate(u)}
                    >
                      <Shield className="h-3.5 w-3.5" />
                      Statut
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={Boolean(moderating)} onOpenChange={(open) => !open && setModerating(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Modérer le compte</DialogTitle>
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
