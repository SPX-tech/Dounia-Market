'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  Store,
  Package,
  ShoppingBag,
  Scale,
  Flag,
  Mail,
  ExternalLink,
  LogOut,
  Menu,
  X,
  Loader2,
} from '@/components/icons'
import { cn } from '@/lib/utils'
import { useAuth } from '@/stores/auth'
import { BrandMark } from '@/components/shop/brand-mark'
import { NotificationsCenter } from '@/components/shop/notifications-center'
import { getInitials } from '@/components/admin/admin-kit'

const NAV = [
  { href: '/admin', label: "Vue d'ensemble", icon: LayoutDashboard, exact: true },
  { href: '/admin/clients', label: 'Clients', icon: Users },
  { href: '/admin/vendeurs', label: 'Vendeurs', icon: Store },
  { href: '/admin/stocks', label: 'Annonces et catégories', icon: Package },
  { href: '/admin/commandes', label: 'Commandes et paiements', icon: ShoppingBag },
  { href: '/admin/finances', label: 'Litiges et retraits', icon: Scale },
  { href: '/admin/signalements', label: 'Signalements', icon: Flag },
  { href: '/admin/messages', label: 'Messages', icon: Mail },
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
      <div className="flex min-h-[100dvh] items-center justify-center bg-background text-sm text-muted-foreground">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent" />
        Chargement du back-office...
      </div>
    )
  }

  if (!isAdmin) return null

  const isActive = (item: { href: string; exact?: boolean }) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href)

  const Sidebar = (
    <div className="flex h-full flex-col bg-[#0F2921] text-white">
      <div className="flex h-[68px] items-center justify-between border-b border-white/10 px-5">
        <Link href="/admin" className="min-w-0">
          <BrandMark inverted />
          <p className="mt-1 pl-[38px] text-[10px] font-medium uppercase tracking-[0.14em] text-white/55">
            Back-office
          </p>
        </Link>
        <button
          type="button"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white lg:hidden"
          onClick={() => setOpenPath(null)}
          aria-label="Fermer le menu"
          title="Fermer le menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV.map((item) => {
          const Icon = item.icon
          const active = isActive(item)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpenPath(null)}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] font-medium transition-colors',
                active
                  ? 'bg-[#1A4236] text-white'
                  : 'text-white/68 hover:bg-white/8 hover:text-white',
              )}
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          )
        })}

        <div className="mt-4 border-t border-white/10 pt-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] text-white/60 transition-colors hover:bg-white/8 hover:text-white"
          >
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center">
              <ExternalLink className="h-[17px] w-[17px]" aria-hidden="true" />
            </span>
            <span>Voir la boutique</span>
          </Link>
        </div>
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1C493C] text-xs font-semibold text-white">
            {getInitials(user?.display_name, 'A')}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {user?.display_name || 'Administrateur'}
            </p>
            <p className="truncate text-[11px] text-white/55">
              {primaryRole === 'super_admin' ? 'Direction' : 'Administrateur'}
            </p>
          </div>
          <NotificationsCenter
            side="right"
            className="hidden h-8 w-8 rounded-lg text-white/60 hover:bg-white/10 hover:text-white lg:inline-flex"
          />
          <button
            type="button"
            onClick={() => logout()}
            aria-label="Déconnexion"
            title="Déconnexion"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/60 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-[17px] w-[17px]" aria-hidden="true" />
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
          <div className="absolute inset-0 bg-foreground/45" onClick={() => setOpenPath(null)} />
          <div className="absolute inset-y-0 left-0 w-[260px]">{Sidebar}</div>
        </div>
      )}

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur lg:hidden">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpenPath(pathname)}
              aria-label="Ouvrir le menu"
              title="Ouvrir le menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-foreground hover:bg-secondary"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <BrandMark />
          </div>
          <div className="flex items-center gap-1.5">
            <NotificationsCenter />
            <span className="rounded-full bg-[#F6F7F5] px-2.5 py-1 text-[11px] font-medium text-foreground">
              Back-office
            </span>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
