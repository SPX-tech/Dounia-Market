'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Package,
  ShoppingBag,
  Wallet,
  AlertTriangle,
  PlusCircle,
  ArrowRight,
  TrendingUp,
  ShieldAlert,
  Lock,
} from '@/components/icons'
import { useAuth } from '@/stores/auth'
import { v2Catalog, v2SellerOrders, v2Wallet } from '@/lib/v2/client'
import type { ListingSummary, SellerSuborderView, WalletBalance } from '@/lib/v2/types'
import {
  PageHeader,
  StatCard,
  StatusBadge,
  LoadingRows,
  EmptyState,
  formatCurrency,
  formatDate,
  parseDeliveryAddress,
} from '@/components/merchant/merchant-kit'
import { Button } from '@/components/ui/button'

export default function MerchantDashboardPage() {
  const status = useAuth((s) => s.status)
  const seller = useAuth((s) => s.seller)

  const [balances, setBalances] = useState<WalletBalance[]>([])
  const [listings, setListings] = useState<ListingSummary[]>([])
  const [listingsTotal, setListingsTotal] = useState(0)
  const [suborders, setSuborders] = useState<SellerSuborderView[]>([])
  const [ordersTotal, setOrdersTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (status !== 'authenticated') return
    let active = true

    Promise.allSettled([
      v2Wallet.balances(),
      v2Catalog.listMyListings({ limit: 100 }),
      v2SellerOrders.list({ limit: 20 }),
    ])
      .then(([balRes, listRes, ordRes]) => {
        if (!active) return
        if (balRes.status === 'fulfilled') {
          setBalances(balRes.value.balances ?? [])
        }
        if (listRes.status === 'fulfilled') {
          setListings(listRes.value.items ?? [])
          setListingsTotal(listRes.value.total ?? (listRes.value.items?.length ?? 0))
        }
        if (ordRes.status === 'fulfilled') {
          setSuborders(ordRes.value.suborders ?? [])
          setOrdersTotal(ordRes.value.total ?? (ordRes.value.suborders?.length ?? 0))
        }
        if (
          balRes.status === 'rejected' &&
          listRes.status === 'rejected' &&
          ordRes.status === 'rejected'
        ) {
          setError("Impossible de charger les données de l'espace vendeur.")
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [status])

  const primaryBalance =
    balances.find((b) => b.currency === 'XAF') || balances[0] || {
      currency: 'XAF' as const,
      available_minor: 0,
      held_in_escrow_minor: 0,
      pending_payouts_minor: 0,
    }

  const secondaryBalancesHint = balances
    .filter((b) => b.currency !== primaryBalance.currency)
    .map((b) => formatCurrency(b.available_minor, b.currency))
    .join(' | ')

  const activeListings = listings.filter((l) => l.status === 'active').length
  const draftListings = listings.filter((l) => l.status === 'draft').length
  const lowStockListings = listings.filter((l) => l.status === 'active' && l.stock_qty <= 2).length

  const ordersToPrepare = suborders.filter(
    (s) => ['confirmed', 'paid', 'preparing'].includes(s.status),
  ).length
  const disputedCount = suborders.filter((s) => s.status === 'disputed').length

  const verificationStatus = seller?.profile.verification_status ?? 'none'
  const recentOrders = suborders.slice(0, 5)

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tableau de bord Vendeur"
        subtitle="Suivi de vos annonces C2C et B2C, commandes sous séquestre et solde multi-devises."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" className="gap-2">
              <Link href="/vendeur/produits/nouveau">
                <PlusCircle className="h-4 w-4" />
                Nouvelle annonce
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-2">
              <Link href="/vendeur/finances">
                <Wallet className="h-4 w-4" />
                Demander un retrait
              </Link>
            </Button>
          </div>
        }
      />

      {verificationStatus === 'none' && (
        <div className="rounded-2xl bg-[#F6F7F5] p-4 dark:bg-secondary/60">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">
                Passez au Palier 1 ou Palier 2 pour augmenter votre visibilité
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Votre compte est actuellement au Palier 0. La vérification vous permet d'afficher un badge de confiance et d'ouvrir des boutiques professionnelles.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="shrink-0 text-xs">
              <Link href="/vendeur/parametres">Demander une vérification</Link>
            </Button>
          </div>
        </div>
      )}

      {verificationStatus === 'pending' && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-800 dark:text-amber-300">
          <div className="flex flex-wrap items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Vérification de votre compte vendeur en cours</p>
              <p className="mt-1 text-xs leading-relaxed opacity-90">
                Votre demande de passage de palier est en cours d'examen par notre équipe. Vous pouvez continuer à publier et gérer vos commandes.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="shrink-0 bg-card text-xs">
              <Link href="/vendeur/parametres">Voir mon dossier</Link>
            </Button>
          </div>
        </div>
      )}

      {verificationStatus === 'rejected' && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-800 dark:text-rose-300">
          <div className="flex flex-wrap items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Demande de vérification refusée</p>
              <p className="mt-1 text-xs leading-relaxed opacity-90">
                Mettez à jour vos informations commerciales ou votre identifiant fiscal pour soumettre une nouvelle demande.
              </p>
            </div>
            <Button asChild variant="outline" size="sm" className="shrink-0 bg-card text-xs">
              <Link href="/vendeur/parametres">Corriger mon dossier</Link>
            </Button>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingRows count={4} />
      ) : error ? (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 p-6 text-center text-sm text-destructive">
          {error}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              href="/vendeur/finances"
              label={`Solde disponible (${primaryBalance.currency})`}
              value={formatCurrency(primaryBalance.available_minor, primaryBalance.currency)}
              hint={
                secondaryBalancesHint
                  ? `Autres devises: ${secondaryBalancesHint}`
                  : 'Prêt pour retrait Mobile Money ou virement'
              }
              icon={<TrendingUp className="h-4 w-4" />}
            />
            <StatCard
              href="/vendeur/finances"
              label="Fonds sous séquestre"
              value={formatCurrency(primaryBalance.held_in_escrow_minor, primaryBalance.currency)}
              hint={
                primaryBalance.pending_payouts_minor > 0
                  ? `Retraits en attente: ${formatCurrency(primaryBalance.pending_payouts_minor, primaryBalance.currency)}`
                  : 'Libérés dès confirmation de livraison'
              }
              icon={<Lock className="h-4 w-4" />}
            />
            <StatCard
              href="/vendeur/commandes"
              label="Commandes à traiter"
              value={ordersToPrepare}
              hint={
                disputedCount > 0
                  ? `${ordersTotal} au total, ${disputedCount} en litige`
                  : `${ordersTotal} sous-commandes enregistrées`
              }
              icon={<ShoppingBag className="h-4 w-4" />}
            />
            <StatCard
              href="/vendeur/produits"
              label="Annonces actives"
              value={`${activeListings} / ${listingsTotal}`}
              hint={
                lowStockListings > 0
                  ? `${lowStockListings} avec stock faible, ${draftListings} brouillon(s)`
                  : `${draftListings} brouillon(s) en attente de publication`
              }
              icon={
                lowStockListings > 0 ? (
                  <AlertTriangle className="h-4 w-4" />
                ) : (
                  <Package className="h-4 w-4" />
                )
              }
            />
          </div>

          <div className="rounded-2xl bg-[#F6F7F5] p-6 dark:bg-secondary/50">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h3 className="font-sans text-[15px] font-semibold text-foreground">
                  Paiements protégés par séquestre Dounia
                </h3>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                  Chaque commande payée place les fonds sous séquestre jusqu'à la remise avec code PIN ou confirmation de livraison. Préparez rapidement vos articles et renseignez le code de suivi lors de l'expédition.
                </p>
              </div>
              <Button asChild variant="outline" size="sm" className="shrink-0 gap-1.5 bg-card text-xs">
                <Link href="/vendeur/commandes">
                  Gérer mes commandes
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <h2 className="font-sans text-[15px] font-semibold text-foreground">Commandes récentes</h2>
                <p className="text-xs text-muted-foreground">Vos 5 dernières sous-commandes reçues</p>
              </div>
              <Link
                href="/vendeur/commandes"
                className="flex items-center gap-1 text-xs font-semibold text-accent hover:underline"
              >
                Toutes les commandes
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {recentOrders.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="Aucune commande pour le moment"
                  message="Publiez vos premières annonces pour recevoir des commandes et suivre vos revenus ici."
                  action={
                    <Button asChild size="sm">
                      <Link href="/vendeur/produits/nouveau">Créer une annonce</Link>
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-[#F6F7F5] text-[11px] font-medium uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                    <tr>
                      <th className="px-5 py-3">Référence</th>
                      <th className="px-5 py-3">Destination</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Net vendeur</th>
                      <th className="px-5 py-3">Statut</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {recentOrders.map((sub) => {
                      const addr = parseDeliveryAddress(sub.delivery_address)
                      return (
                        <tr key={sub.id} className="transition-colors hover:bg-secondary/20">
                          <td className="px-5 py-3.5 font-mono text-xs font-semibold text-foreground">
                            {sub.order_reference}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-muted-foreground">
                            {addr.city || '-'}
                          </td>
                          <td className="px-5 py-3.5 text-xs text-muted-foreground">
                            {formatDate(sub.created_at)}
                          </td>
                          <td className="px-5 py-3.5 font-semibold text-foreground tabular-nums">
                            {formatCurrency(sub.seller_net_minor, sub.currency)}
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={sub.status} />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <Button asChild variant="ghost" size="sm" className="text-xs">
                              <Link href={`/vendeur/commandes/${sub.id}`}>Détails</Link>
                            </Button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
