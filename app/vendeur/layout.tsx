'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Wallet,
  ShieldCheck,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Store,
  Loader2,
  ArrowRight,
} from '@/components/icons'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/auth'
import { v2Sellers } from '@/lib/v2/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage, getInitials } from '@/components/merchant/merchant-kit'

const NAV_ITEMS = [
  { href: '/vendeur', label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { href: '/vendeur/produits', label: 'Mes annonces', icon: Package },
  { href: '/vendeur/commandes', label: 'Commandes', icon: ShoppingBag },
  { href: '/vendeur/finances', label: 'Portefeuille', icon: Wallet },
  { href: '/vendeur/parametres', label: 'Boutique & KYC', icon: ShieldCheck },
]

export default function MerchantLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === pathname

  const user = useAuth((s) => s.user)
  const seller = useAuth((s) => s.seller)
  const status = useAuth((s) => s.status)
  const isSeller = useAuth((s) => s.isSeller)()
  const isAdmin = useAuth((s) => s.isAdmin)()
  const primaryRole = useAuth((s) => s.primaryRole)()
  const checkSession = useAuth((s) => s.checkSession)
  const logout = useAuth((s) => s.logout)

  const [storeName, setStoreName] = useState('')
  const [city, setCity] = useState("N'Djamena")
  const [activating, setActivating] = useState(false)

  useEffect(() => {
    if (status === 'guest') {
      const next = encodeURIComponent(pathname || '/vendeur')
      router.replace(`/auth/login?next=${next}`)
    }
  }, [status, pathname, router])

  const canAccess = isSeller || isAdmin

  const handleActivateSeller = async (e: React.FormEvent) => {
    e.preventDefault()
    setActivating(true)
    try {
      await v2Sellers.activate({
        store_name: storeName.trim() || undefined,
        city: city.trim() || undefined,
        country_code: 'TD',
      })
      await checkSession(true)
      toast.success('Compte vendeur Palier 0 activé. Bienvenue sur votre espace !')
    } catch (err) {
      toast.error(getErrorMessage(err, "Impossible d'activer votre compte vendeur."))
    } finally {
      setActivating(false)
    }
  }

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent" />
        Chargement de l'espace vendeur...
      </div>
    )
  }

  if (status === 'guest') return null

  if (!canAccess) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background p-4">
        <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-soft sm:p-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
              <Store className="h-5 w-5" />
            </span>
            <div>
              <h1 className="font-display text-xl font-bold text-foreground">
                Activer mon espace vendeur
              </h1>
              <p className="text-xs text-muted-foreground">
                Palier 0 instantané: publiez vos annonces C2C et recevez vos paiements sous séquestre.
              </p>
            </div>
          </div>

          <form onSubmit={handleActivateSeller} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="activate-store-name">Nom de votre boutique personnelle (optionnel)</Label>
              <Input
                id="activate-store-name"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder={user?.display_name ? `Boutique de ${user.display_name}` : 'Ex : Boutique Sahel Tech'}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="activate-city">Ville principale</Label>
              <Input
                id="activate-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Ex : N'Djamena, Moundou, Paris..."
              />
            </div>

            <Button type="submit" disabled={activating} className="w-full gap-2">
              {activating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Activation en cours...
                </>
              ) : (
                <>
                  Activer en 1 clic (Palier 0)
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <Link href="/devenir-vendeur" className="font-medium text-foreground hover:text-accent">
              En savoir plus sur les paliers vendeur
            </Link>
            <Link href="/" className="hover:text-foreground">
              Retour à la boutique
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const isActive = (item: { href: string; exact?: boolean }) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href)

  const roleLabel =
    primaryRole === 'super_admin'
      ? 'Direction'
      : primaryRole === 'admin'
        ? 'Administrateur'
        : seller
          ? `Vendeur Palier ${seller.profile.tier}`
          : 'Vendeur'

  const Sidebar = (
    <div className="flex h-full flex-col border-r border-border bg-card text-foreground">
      <div className="flex h-16 items-center gap-2.5 border-b border-border px-5">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <Store className="h-5 w-5" strokeWidth={2} />
        </span>
        <div className="leading-tight">
          <p className="font-display text-sm font-bold tracking-tight">Dounia Vendeur</p>
          <p className="text-[11px] text-muted-foreground">Espace C2C & Boutiques</p>
        </div>
        <button
          type="button"
          className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground lg:hidden"
          onClick={() => setOpenPath(null)}
          aria-label="Fermer le menu"
          title="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = isActive(item)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpenPath(null)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                active
                  ? 'bg-accent/10 font-semibold text-accent'
                  : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
              {item.label}
            </Link>
          )
        })}

        <div className="mt-4 border-t border-border pt-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ExternalLink className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
            Voir la boutique client
          </Link>
        </div>
      </nav>

      <div className="border-t border-border bg-secondary/30 p-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/20 bg-accent/10 text-sm font-bold text-accent">
            {getInitials(user?.display_name, 'V')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">
              {user?.display_name || 'Vendeur'}
            </p>
            <p className="truncate text-xs text-muted-foreground">{roleLabel}</p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            aria-label="Déconnexion"
            title="Déconnexion"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:text-destructive"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-[100dvh] bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] lg:block">{Sidebar}</aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-foreground/40 backdrop-blur-xs"
            onClick={() => setOpenPath(null)}
          />
          <div className="absolute inset-y-0 left-0 w-[260px]">{Sidebar}</div>
        </div>
      )}

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpenPath(pathname)}
              aria-label="Ouvrir le menu"
              title="Ouvrir le menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display font-bold">Dounia Vendeur</span>
          </div>
          <span className="rounded-md border border-accent/20 bg-accent/10 px-2 py-0.5 text-[11px] font-semibold text-accent">
            {roleLabel}
          </span>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
