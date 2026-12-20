'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Heart,
  Menu,
  MessageSquare,
  Search,
  Shield,
  ShoppingBag,
  Store,
  User,
} from 'lucide-react'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { CurrencySelector } from './currency-selector'
import { NotificationsCenter } from './notifications-center'
import { useCart, selectItemCount } from '@/stores/cart'
import { useFavorites, selectFavCount } from '@/stores/favorites'
import { useAuth } from '@/stores/auth'
import { useNotifications } from '@/stores/notifications'

// Hydration-safe client flag: false during SSR and initial hydration, true after.
const subscribeNoop = () => () => {}
function useMounted() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  )
}

function CountBadge({ value }: { value: number }) {
  if (value <= 0) return null
  return (
    <motion.span
      key={value}
      initial={{ scale: 0.5 }}
      animate={{ scale: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 18 }}
      className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground tabular-nums"
    >
      {value > 99 ? '99+' : value}
    </motion.span>
  )
}

export function SiteHeader() {
  const pathname = usePathname()
  const mounted = useMounted()
  const [menuOpen, setMenuOpen] = useState(false)
  const openCart = useCart((s) => s.open)
  const cartCount = useCart(selectItemCount)
  const favCount = useFavorites(selectFavCount)
  const authStatus = useAuth((s) => s.status)
  const sellerFlag = useAuth((s) => s.isSeller())
  const adminFlag = useAuth((s) => s.isAdmin())
  const primaryRole = useAuth((s) => s.primaryRole())
  const unreadMessages = useNotifications((s) =>
    s.items.filter(
      (n) => (n.kind === 'message' || n.kind === 'offer') && !s.readIds.includes(n.id),
    ).length,
  )

  const sellHref = sellerFlag ? '/vendeur' : '/devenir-vendeur'
  const sellLabel = sellerFlag ? 'Espace Vendeur' : 'Vendre'

  const navItems = [
    { href: '/catalogue', label: 'Catalogue' },
    { href: '/comment-ca-marche', label: 'Comment ca marche' },
    { href: '/suivi', label: 'Suivi' },
    ...(mounted && authStatus === 'authenticated'
      ? [{ href: '/messages', label: 'Messages' }]
      : []),
    ...(mounted && adminFlag && primaryRole !== 'buyer'
      ? [{ href: '/admin', label: 'Admin' }]
      : []),
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-3">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Dounia Market, accueil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="Dounia Market" className="h-7 w-auto sm:h-8" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'relative rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  active ? 'font-semibold text-primary' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {item.label}
                {item.href === '/messages' && mounted && unreadMessages > 0 && (
                  <span className="ml-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-bold text-accent-foreground tabular-nums">
                    {unreadMessages > 99 ? '99+' : unreadMessages}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <Button
            asChild
            size="sm"
            variant={sellerFlag ? 'outline' : 'default'}
            className="hidden sm:inline-flex"
          >
            <Link href={sellHref}>
              <Store className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              {sellLabel}
            </Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="text-muted-foreground"
            aria-label="Rechercher"
            title="Rechercher"
          >
            <Link href="/catalogue">
              <Search className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </Button>

          <CurrencySelector className="hidden h-9 w-[88px] md:flex" />

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative hidden text-muted-foreground sm:flex"
            aria-label="Messages"
            title="Messages"
          >
            <Link href="/messages">
              <MessageSquare className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              {mounted && <CountBadge value={unreadMessages} />}
            </Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative hidden text-muted-foreground sm:flex"
            aria-label="Favoris"
            title="Favoris"
          >
            <Link href="/favoris">
              <Heart className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
              {mounted && <CountBadge value={favCount} />}
            </Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="hidden text-muted-foreground sm:flex"
            aria-label="Mon compte"
            title="Mon compte"
          >
            <Link href={mounted && authStatus === 'authenticated' ? '/compte' : '/auth/login'}>
              <User className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </Link>
          </Button>

          {mounted && <NotificationsCenter />}

          <Button
            variant="ghost"
            size="icon"
            className="relative text-muted-foreground"
            aria-label="Panier"
            title="Panier"
            onClick={openCart}
          >
            <ShoppingBag className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            {mounted && <CountBadge value={cartCount} />}
          </Button>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Menu">
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <SheetTitle className="font-display text-lg">Menu</SheetTitle>
              <nav className="mt-6 flex flex-col gap-1">
                <Link
                  href={sellHref}
                  onClick={() => setMenuOpen(false)}
                  className="mb-2 inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground"
                >
                  <Store className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  {sellLabel}
                </Link>
                {navItems
                  .filter((i) => i.href !== '/admin')
                  .map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="rounded-lg px-3 py-3 text-sm font-medium hover:bg-secondary"
                    >
                      {item.label}
                    </Link>
                  ))}
                <Link
                  href="/messages"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-3 text-sm font-medium hover:bg-secondary"
                >
                  <span>Messages</span>
                  {mounted && unreadMessages > 0 && (
                    <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-foreground tabular-nums">
                      {unreadMessages}
                    </span>
                  )}
                </Link>
                <Link
                  href="/favoris"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-3 text-sm font-medium hover:bg-secondary"
                >
                  Favoris
                </Link>
                <Link
                  href={mounted && authStatus === 'authenticated' ? '/compte' : '/auth/login'}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-3 text-sm font-medium hover:bg-secondary"
                >
                  {mounted && authStatus === 'authenticated' ? 'Mon compte' : 'Connexion'}
                </Link>
                {mounted && adminFlag && (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-3 text-sm font-medium hover:bg-secondary"
                  >
                    <Shield className="h-4 w-4 text-primary" strokeWidth={1.75} aria-hidden="true" />
                    Administration
                  </Link>
                )}
              </nav>
              <div className="mt-6 border-t pt-4">
                <CurrencySelector className="w-full" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}
