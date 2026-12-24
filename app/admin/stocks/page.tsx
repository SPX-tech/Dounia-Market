'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Package, FolderTree, Search, Shield, PlusCircle, Pencil, RefreshCw, ExternalLink } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { v2Admin, v2Catalog } from '@/lib/v2/client'
import type { AdminListingSummary, Category } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusBadge,
  formatMoney,
  getErrorMessage,
} from '@/components/admin/admin-kit'
import { categoryLabel } from '@/components/shop/categories-meta'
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
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

export default function AdminCatalogAndCategories() {
  const authStatus = useAuth((s) => s.status)

  const [listings, setListings] = useState<AdminListingSummary[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [modFilter, setModFilter] = useState('all')

  // Moderate listing dialog
  const [modTarget, setModTarget] = useState<AdminListingSummary | null>(null)
  const [modStatus, setModStatus] = useState<'approved' | 'pending' | 'rejected'>('approved')
  const [modNote, setModNote] = useState('')
  const [modRemove, setModRemove] = useState(false)
  const [savingMod, setSavingMod] = useState(false)

  // Category create/edit dialog
  const [catDialogOpen, setCatDialogOpen] = useState(false)
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [catName, setCatName] = useState('')
  const [catSlug, setCatSlug] = useState('')
  const [catParentId, setCatParentId] = useState('none')
  const [catSortOrder, setCatSortOrder] = useState('0')
  const [catActive, setCatActive] = useState(true)
  const [savingCat, setSavingCat] = useState(false)

  const refreshAll = async (q: string, st: string, ms: string) => {
    setLoading(true)
    const [listRes, catRes] = await Promise.allSettled([
      v2Admin.listListings({
        q: q.trim() || undefined,
        status: st !== 'all' ? st : undefined,
        moderation_status: ms !== 'all' ? ms : undefined,
        limit: 100,
      }),
      v2Catalog.listCategories(true),
    ])
    if (listRes.status === 'fulfilled') setListings(listRes.value.listings ?? [])
    if (catRes.status === 'fulfilled') setCategories(catRes.value.items ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    const timer = setTimeout(() => {
      Promise.allSettled([
        v2Admin.listListings({
          q: search.trim() || undefined,
          status: statusFilter !== 'all' ? statusFilter : undefined,
          moderation_status: modFilter !== 'all' ? modFilter : undefined,
          limit: 100,
        }),
        v2Catalog.listCategories(true),
      ])
        .then(([listRes, catRes]) => {
          if (!active) return
          if (listRes.status === 'fulfilled') setListings(listRes.value.listings ?? [])
          if (catRes.status === 'fulfilled') setCategories(catRes.value.items ?? [])
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }, 180)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [authStatus, search, statusFilter, modFilter])

  const openModerate = (listing: AdminListingSummary) => {
    setModTarget(listing)
    setModStatus(
      listing.moderation_status === 'rejected'
        ? 'rejected'
        : listing.moderation_status === 'pending'
          ? 'pending'
          : 'approved',
    )
    setModNote('')
    setModRemove(listing.status === 'removed')
  }

  const handleModerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!modTarget) return
    setSavingMod(true)
    try {
      const res = await v2Admin.moderateListing(modTarget.id, {
        moderation_status: modStatus,
        note: modNote.trim() || undefined,
        remove: modRemove,
      })
      setListings((prev) =>
        prev.map((l) =>
          l.id === res.listing_id
            ? { ...l, status: res.status, moderation_status: res.moderation_status }
            : l,
        ),
      )
      toast.success('Décision de modération enregistrée.')
      setModTarget(null)
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de modérer cette annonce.'))
    } finally {
      setSavingMod(false)
    }
  }

  const openCreateCat = () => {
    setEditingCat(null)
    setCatName('')
    setCatSlug('')
    setCatParentId('none')
    setCatSortOrder(String(categories.length))
    setCatActive(true)
    setCatDialogOpen(true)
  }

  const openEditCat = (cat: Category) => {
    setEditingCat(cat)
    setCatName(cat.name)
    setCatSlug(cat.slug)
    setCatParentId(cat.parent_id || 'none')
    setCatSortOrder(String(cat.sort_order))
    setCatActive(cat.is_active)
    setCatDialogOpen(true)
  }

  const handleSaveCat = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!catName.trim()) {
      toast.error('Le nom de la catégorie est requis.')
      return
    }
    const sortNum = Number.parseInt(catSortOrder, 10)
    setSavingCat(true)
    try {
      if (editingCat) {
        const updated = await v2Catalog.updateCategory(editingCat.id, {
          name: catName.trim(),
          slug: catSlug.trim() || undefined,
          parent_id: catParentId !== 'none' ? catParentId : undefined,
          clear_parent: catParentId === 'none' && Boolean(editingCat.parent_id),
          sort_order: Number.isInteger(sortNum) ? sortNum : 0,
          is_active: catActive,
        })
        setCategories((prev) => prev.map((c) => (c.id === editingCat.id ? updated : c)))
        toast.success('Catégorie mise à jour.')
      } else {
        const created = await v2Catalog.createCategory({
          name: catName.trim(),
          slug: catSlug.trim() || undefined,
          parent_id: catParentId !== 'none' ? catParentId : undefined,
          sort_order: Number.isInteger(sortNum) ? sortNum : 0,
          is_active: catActive,
        })
        setCategories((prev) => [...prev, created])
        toast.success('Catégorie créée.')
      }
      setCatDialogOpen(false)
    } catch (err) {
      toast.error(getErrorMessage(err, "Impossible d'enregistrer la catégorie."))
    } finally {
      setSavingCat(false)
    }
  }

  const handleToggleCatActive = async (cat: Category, nextActive: boolean) => {
    try {
      const updated = await v2Catalog.updateCategory(cat.id, { is_active: nextActive })
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)))
      toast.success(nextActive ? 'Catégorie activée.' : 'Catégorie désactivée.')
    } catch (err) {
      toast.error(getErrorMessage(err, 'Impossible de modifier le statut.'))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Annonces et catégories"
        subtitle="Modérez toutes les annonces (brouillons, actives, suspendues, rejetées) et gérez l'arborescence."
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refreshAll(search, statusFilter, modFilter)}
              disabled={loading}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Actualiser
            </Button>
            <Button size="sm" onClick={openCreateCat} className="gap-1.5">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Nouvelle catégorie
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="listings">
        <TabsList className="mb-4">
          <TabsTrigger value="listings" className="gap-1.5">
            <Package className="h-4 w-4" aria-hidden="true" />
            Annonces ({listings.length})
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-1.5">
            <FolderTree className="h-4 w-4" aria-hidden="true" />
            Catégories ({categories.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="listings" className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative max-w-md flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                placeholder="Titre, vendeur, ville ou slug..."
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
                value={statusFilter}
                onValueChange={(v) => {
                  setLoading(true)
                  setStatusFilter(v)
                }}
              >
                <SelectTrigger className="w-40 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous statuts</SelectItem>
                  <SelectItem value="active">Actives</SelectItem>
                  <SelectItem value="draft">Brouillons</SelectItem>
                  <SelectItem value="paused">En pause</SelectItem>
                  <SelectItem value="reserved">Réservées</SelectItem>
                  <SelectItem value="sold">Vendues</SelectItem>
                  <SelectItem value="removed">Retirées</SelectItem>
                </SelectContent>
              </UiSelect>

              <UiSelect
                value={modFilter}
                onValueChange={(v) => {
                  setLoading(true)
                  setModFilter(v)
                }}
              >
                <SelectTrigger className="w-44 bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Toute modération</SelectItem>
                  <SelectItem value="approved">Approuvées</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="rejected">Rejetées</SelectItem>
                </SelectContent>
              </UiSelect>
            </div>
          </div>

          {loading ? (
            <LoadingRows rows={6} />
          ) : listings.length === 0 ? (
            <EmptyState
              title="Aucune annonce trouvée"
              hint="Aucune annonce ne correspond aux filtres sélectionnés."
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Annonce</th>
                    <th className="px-4 py-3 font-medium">Vendeur / Ville</th>
                    <th className="px-4 py-3 font-medium">Prix</th>
                    <th className="px-4 py-3 font-medium">Stock</th>
                    <th className="px-4 py-3 font-medium">Statuts</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {listings.map((l) => (
                    <tr key={l.id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {l.primary_image_url ? (
                            <img
                              src={l.primary_image_url}
                              alt=""
                              className="h-10 w-10 shrink-0 rounded-lg bg-[#F6F7F5] object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#F6F7F5] text-muted-foreground dark:bg-secondary">
                              <Package className="h-4 w-4" aria-hidden="true" />
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{l.title}</p>
                            <p className="text-xs text-muted-foreground">
                              {l.category_name} | {l.listing_type.toUpperCase()}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground">{l.seller_name}</p>
                        <p>
                          {l.store_name} | {l.city}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground tabular-nums whitespace-nowrap">
                        {formatMoney(l.price_minor, l.currency)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">{l.stock_qty}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center gap-1">
                          <StatusBadge status={l.status} />
                          <StatusBadge status={l.moderation_status} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {l.status === 'active' && (
                            <Button
                              asChild
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              aria-label="Ouvrir sur la boutique"
                              title="Ouvrir sur la boutique"
                            >
                              <Link href={`/produit/${encodeURIComponent(l.slug)}`} target="_blank">
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </Link>
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1.5 text-xs"
                            onClick={() => openModerate(l)}
                          >
                            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                            Modérer
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="categories">
          {loading ? (
            <LoadingRows rows={5} />
          ) : categories.length === 0 ? (
            <EmptyState
              title="Aucune catégorie"
              hint="Créez la première catégorie pour structurer la boutique."
              action={
                <Button size="sm" onClick={openCreateCat}>
                  Créer une catégorie
                </Button>
              }
            />
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nom</th>
                    <th className="px-4 py-3 font-medium">Slug</th>
                    <th className="px-4 py-3 font-medium">Parent</th>
                    <th className="px-4 py-3 font-medium">Ordre</th>
                    <th className="px-4 py-3 font-medium">Active</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {categories.map((cat) => {
                    const parent = cat.parent_id
                      ? categories.find((c) => c.id === cat.parent_id)
                      : null
                    return (
                      <tr key={cat.id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                        <td className="px-4 py-3 font-medium text-foreground">{cat.name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {cat.slug}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {parent?.name || '-'}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs tabular-nums">
                          {cat.sort_order}
                        </td>
                        <td className="px-4 py-3">
                          <Switch
                            checked={cat.is_active}
                            onCheckedChange={(checked) => handleToggleCatActive(cat, checked)}
                            aria-label={`Activer ${cat.name}`}
                          />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 gap-1 text-xs"
                            onClick={() => openEditCat(cat)}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Modifier
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Moderate Listing Dialog */}
      <Dialog open={Boolean(modTarget)} onOpenChange={(o) => !o && setModTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans">Modérer l'annonce</DialogTitle>
            <DialogDescription className="truncate">{modTarget?.title}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleModerate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Statut de modération</Label>
              <UiSelect
                value={modStatus}
                onValueChange={(v) => setModStatus(v as 'approved' | 'pending' | 'rejected')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="approved">Approuvée</SelectItem>
                  <SelectItem value="pending">En attente</SelectItem>
                  <SelectItem value="rejected">Rejetée</SelectItem>
                </SelectContent>
              </UiSelect>
            </div>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-[#F6F7F5] p-3 text-xs font-medium dark:bg-secondary/50">
              <Checkbox
                checked={modRemove}
                onCheckedChange={(val) => setModRemove(val === true)}
              />
              <span>Retirer l'annonce de la vente</span>
            </label>
            <div className="space-y-1.5">
              <Label htmlFor="mod-listing-note">Note de modération (optionnel)</Label>
              <Textarea
                id="mod-listing-note"
                rows={3}
                value={modNote}
                onChange={(e) => setModNote(e.target.value)}
                placeholder="Motif du rejet ou du retrait..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModTarget(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={savingMod}>
                {savingMod ? 'Validation...' : 'Enregistrer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Category Create/Edit Dialog */}
      <Dialog open={catDialogOpen} onOpenChange={setCatDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-sans">
              {editingCat ? 'Modifier la catégorie' : 'Nouvelle catégorie'}
            </DialogTitle>
            <DialogDescription>
              Définissez le nom, le slug URL et l'ordre d'affichage dans le catalogue.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCat} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="cat-name">Nom *</Label>
              <Input
                id="cat-name"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cat-slug">Slug (optionnel)</Label>
              <Input
                id="cat-slug"
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                placeholder="telephones-tablettes"
                className="font-mono text-xs"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Catégorie parente</Label>
                <UiSelect value={catParentId} onValueChange={setCatParentId}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Aucune (racine)</SelectItem>
                    {categories
                      .filter((c) => c.id !== editingCat?.id)
                      .map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {categoryLabel(c)}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </UiSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cat-sort">Ordre</Label>
                <Input
                  id="cat-sort"
                  type="number"
                  value={catSortOrder}
                  onChange={(e) => setCatSortOrder(e.target.value)}
                />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#F6F7F5] p-3 dark:bg-secondary/50">
              <span className="text-sm font-medium text-foreground">Catégorie active</span>
              <Switch
                checked={catActive}
                onCheckedChange={setCatActive}
                aria-label="Catégorie active"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCatDialogOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={savingCat}>
                {savingCat ? 'Enregistrement...' : 'Enregistrer'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
