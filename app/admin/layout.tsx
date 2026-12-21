'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Package,
  Warehouse,
  Truck,
  Users,
  ShieldAlert,
  Wallet,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Sprout,
  Barcode,
  Plane,
  Loader2,
} from '@/components/icons'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/auth'
import { getInitials } from '@/components/admin/admin-kit'

const NAV = [
  { href: '/admin', label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { href: '/admin/commandes', label: 'Commandes & Actions', icon: Package },
  { href: '/admin/finances', label: 'Finances & Litiges', icon: Wallet },
  { href: '/admin/clients', label: 'Utilisateurs', icon: Users },
  { href: '/admin/equipe', label: 'Vendeurs & Signalements', icon: ShieldAlert },
  { href: '/admin/stocks', label: 'Catalogue & Catégories', icon: Warehouse },
  { href: '/admin/livreurs', label: 'Livreurs (différé)', icon: Truck },
  { href: '/admin/logistique/scan', label: 'Terminal Scan', icon: Barcode },
  { href: '/admin/logistique/manifestes', label: 'Manifestes Fret', icon: Plane },
]

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === pathname

  const user = useAuth((s) => s.user)
  const status = useAuth((s) => s.status)
  const isAdmin = useAuth((s) => s.isAdmin)()
  const primaryRole = useAuth((s) => s.primaryRole)()
  const logout = useAuth((s) => s.logout)

  useEffect(() => {
    if (status === 'guest') {
      const next = encodeURIComponent(pathname || '/admin')
      router.replace(`/auth/login?next=${next}`)
    } else if (status === 'authenticated' && !isAdmin) {
      router.replace('/403')
    }
  }, [status, isAdmin, pathname, router])

  if (status === 'idle' || status === 'loading') {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-background text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent" />
        Chargement...
      </div>
    )
  }

  if (!isAdmin) return null

  const isActive = (item: { href: string; exact?: boolean }) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href)

  const Sidebar = (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-2 border-b border-sidebar-border px-5">
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
          <Sprout className="h-5 w-5" strokeWidth={2} />
        </span>
        <div className="leading-tight">
          <p className="font-display text-sm font-bold">Dounia Market</p>
          <p className="text-xs text-sidebar-foreground/60">Administration</p>
        </div>
        <button
          type="button"
          className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg lg:hidden"
          onClick={() => setOpenPath(null)}
          aria-label="Fermer le menu"
          title="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {NAV.map((item) => {
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpenPath(null)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive(item)
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
              {item.label}
            </Link>
          )
        })}
        <Link
          href="/"
          className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground/60 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
        >
          <ExternalLink className="h-[18px] w-[18px] shrink-0" strokeWidth={1.75} />
          Voir la boutique
        </Link>
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
            {getInitials(user?.display_name, 'A')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.display_name || 'Administrateur'}</p>
            <p className="truncate text-xs text-sidebar-foreground/60">
              {primaryRole === 'super_admin' ? 'Direction' : 'Administrateur'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => logout()}
            aria-label="Déconnexion"
            title="Déconnexion"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-sidebar-foreground/60 transition-colors hover:text-sidebar-foreground"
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
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setOpenPath(null)} />
          <div className="absolute inset-y-0 left-0 w-[260px]">{Sidebar}</div>
        </div>
      )}

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpenPath(pathname)}
            aria-label="Ouvrir le menu"
            title="Ouvrir le menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display font-bold">Administration</span>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
