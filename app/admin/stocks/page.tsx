'use client'

import { useEffect, useState } from 'react'
import { Package, FolderTree, Search, Shield, PlusCircle, Pencil, RefreshCw } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { v2Admin, v2Catalog } from '@/lib/v2/client'
import type { Category, ListingSummary } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatusBadge,
  formatMoney,
  getErrorMessage,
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
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'

export default function AdminCatalogAndCategories() {
  const authStatus = useAuth((s) => s.status)

  const [listings, setListings] = useState<ListingSummary[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // Moderate listing dialog
  const [modListingId, setModListingId] = useState('')
  const [modListingTitle, setModListingTitle] = useState('')
  const [modDialogOpen, setModDialogOpen] = useState(false)
  const [modStatus, setModStatus] = useState<'approved' | 'pending' | 'rejected'>('approved')
  const [modNote, setModNote] = useState('')
  const [modRemove, setModRemove] = useState(false)
  const [savingMod, setSavingMod] = useState(false)

  // Quick manual listing ID input
  const [manualListingId, setManualListingId] = useState('')

  // Category create/edit dialog
  const [catDialogOpen, setCatDialogOpen] = useState(false)
  const [editingCat, setEditingCat] = useState<Category | null>(null)
  const [catName, setCatName] = useState('')
  const [catSlug, setCatSlug] = useState('')
  const [catParentId, setCatParentId] = useState('none')
  const [catSortOrder, setCatSortOrder] = useState('0')
  const [catActive, setCatActive] = useState(true)
  const [savingCat, setSavingCat] = useState(false)

  const refreshAll = async (q: string) => {
    setLoading(true)
    const [listRes, catRes] = await Promise.allSettled([
      v2Catalog.searchListings({ q: q.trim() || undefined, sort: 'newest', limit: 50 }),
      v2Catalog.listCategories(true),
    ])
    if (listRes.status === 'fulfilled') setListings(listRes.value.items ?? [])
    if (catRes.status === 'fulfilled') setCategories(catRes.value.items ?? [])
    setLoading(false)
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    Promise.allSettled([
      v2Catalog.searchListings({ q: search.trim() || undefined, sort: 'newest', limit: 50 }),
      v2Catalog.listCategories(true),
    ])
      .then(([listRes, catRes]) => {
        if (!active) return
        if (listRes.status === 'fulfilled') setListings(listRes.value.items ?? [])
        if (catRes.status === 'fulfilled') setCategories(catRes.value.items ?? [])
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authStatus, search])

  const openModerate = (id: string, title?: string) => {
    setModListingId(id)
    setModListingTitle(title || id)
    setModStatus('approved')
    setModNote('')
    setModRemove(false)
    setModDialogOpen(true)
  }

  const handleModerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!modListingId.trim()) return
    setSavingMod(true)
    try {
      const res = await v2Admin.moderateListing(modListingId.trim(), {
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
      setModDialogOpen(false)
      setManualListingId('')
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
        title="Catalogue, modération et catégories"
        subtitle="Modérez les annonces publiées et gérez l'arborescence des catégories."
        action={
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refreshAll(search)}
              disabled={loading}
              className="gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Actualiser
            </Button>
            <Button size="sm" onClick={openCreateCat} className="gap-1.5">
              <PlusCircle className="h-4 w-4" />
              Nouvelle catégorie
            </Button>
          </div>
        }
      />

      <Tabs defaultValue="listings">
        <TabsList className="mb-4">
          <TabsTrigger value="listings" className="gap-1.5">
            <Package className="h-4 w-4" />
            Modération annonces ({listings.length})
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-1.5">
            <FolderTree className="h-4 w-4" />
            Catégories ({categories.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="listings" className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Rechercher une annonce publiée..."
                value={search}
                onChange={(e) => {
                  setLoading(true)
                  setSearch(e.target.value)
                }}
                className="bg-card pl-9"
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (manualListingId.trim()) openModerate(manualListingId.trim())
              }}
              className="flex gap-2"
            >
              <Input
                placeholder="Modérer directement par listing_id (UUID)..."
                value={manualListingId}
                onChange={(e) => setManualListingId(e.target.value)}
                className="bg-card font-mono text-xs"
              />
              <Button type="submit" variant="outline" size="sm" disabled={!manualListingId.trim()}>
                Modérer
              </Button>
            </form>
          </div>

          {loading ? (
            <LoadingRows rows={6} />
          ) : listings.length === 0 ? (
            <EmptyState
              title="Aucune annonce trouvée"
              hint="Aucune annonce publique ne correspond à votre recherche."
            />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Annonce</th>
                    <th className="px-4 py-3 font-medium">Vendeur / Ville</th>
                    <th className="px-4 py-3 font-medium">Prix</th>
                    <th className="px-4 py-3 font-medium">Stock</th>
                    <th className="px-4 py-3 font-medium">Statut</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {listings.map((l) => (
                    <tr key={l.id} className="hover:bg-secondary/20">
                      <td className="px-4 py-3">
                        <p className="font-medium text-foreground">{l.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {l.category?.name || '-'} | {l.listing_type.toUpperCase()}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        <p className="font-medium text-foreground">{l.seller?.display_name || '-'}</p>
                        <p>{l.city}</p>
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground tabular-nums">
                        {formatMoney(l.price_minor, l.currency)}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">{l.stock_qty}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <StatusBadge status={l.status} />
                          <StatusBadge status={l.moderation_status} />
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 gap-1.5 text-xs"
                          onClick={() => openModerate(l.id, l.title)}
                        >
                          <Shield className="h-3.5 w-3.5" />
                          Modérer
                        </Button>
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
            <div className="overflow-x-auto rounded-xl border border-border bg-card shadow-soft">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Nom</th>
                    <th className="px-4 py-3 font-medium">Slug</th>
                    <th className="px-4 py-3 font-medium">Parent</th>
                    <th className="px-4 py-3 font-medium">Ordre</th>
                    <th className="px-4 py-3 font-medium">Active</th>
                    <th className="px-4 py-3 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {categories.map((cat) => {
                    const parent = cat.parent_id
                      ? categories.find((c) => c.id === cat.parent_id)
                      : null
                    return (
                      <tr key={cat.id} className="hover:bg-secondary/20">
                        <td className="px-4 py-3 font-medium text-foreground">{cat.name}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {cat.slug}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {parent?.name || '-'}
                        </td>
                        <td className="px-4 py-3 text-xs tabular-nums">{cat.sort_order}</td>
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
                            <Pencil className="h-3.5 w-3.5" />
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
      <Dialog open={modDialogOpen} onOpenChange={setModDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Modérer l'annonce</DialogTitle>
            <DialogDescription className="truncate">{modListingTitle}</DialogDescription>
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
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border p-3 text-xs font-medium">
              <Checkbox
                checked={modRemove}
                onCheckedChange={(val) => setModRemove(val === true)}
              />
              <span>Retirer l'annonce de la vente (statut removed)</span>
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
              <Button type="button" variant="outline" onClick={() => setModDialogOpen(false)}>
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
            <DialogTitle className="font-display">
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
                          {c.name}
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
            <div className="flex items-center justify-between rounded-lg border border-border p-3">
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
