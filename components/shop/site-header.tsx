'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  GridViewIcon,
  HeartOrganIcon,
  MenuListIcon,
  PlusAddIcon,
  ShieldPolicyIcon,
  ShoppingBagIcon,
  SmsMessageIcon,
  UserProfileIcon,
} from '@/components/icons'
import { motion } from 'motion/react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { BrandMark } from './brand-mark'
import { CATEGORY_META_BY_SLUG, HEADER_CATEGORY_SLUGS } from './categories-meta'
import { CurrencySelector } from './currency-selector'
import { HeaderSearch } from './header-search'
import { NotificationsCenter } from './notifications-center'
import { useCart, selectItemCount } from '@/stores/cart'
import { useFavorites, selectFavCount } from '@/stores/favorites'
import { useAuth } from '@/stores/auth'
import { useNotifications } from '@/stores/notifications'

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
      className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-foreground tabular-nums"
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

  const sellHref = mounted && sellerFlag ? '/vendeur' : '/devenir-vendeur'
  const sellLabel = mounted && sellerFlag ? 'Espace vendeur' : 'Déposer une annonce'
  const accountHref = mounted && authStatus === 'authenticated' ? '/compte' : '/auth/login'

  const headerCats = HEADER_CATEGORY_SLUGS.map((slug) => CATEGORY_META_BY_SLUG[slug]).filter(Boolean)

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card">
      <div className="container-page flex h-16 items-center gap-3 lg:gap-5">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Dounia Market, accueil">
          <BrandMark />
        </Link>

        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <HeaderSearch className="max-w-2xl" />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <Button
            asChild
            size="sm"
            variant={mounted && sellerFlag ? 'outline' : 'default'}
            className={cn(
              'hidden h-9 rounded-lg px-3.5 text-xs font-medium sm:inline-flex lg:text-[13px]',
              mounted && sellerFlag
                ? 'border-border bg-card text-foreground hover:bg-secondary'
                : 'bg-accent text-accent-foreground hover:bg-accent/90',
            )}
          >
            <Link href={sellHref}>
              <PlusAddIcon size={16} bold aria-hidden="true" />
              <span className="hidden xl:inline">{sellLabel}</span>
              <span className="xl:hidden">{mounted && sellerFlag ? 'Vendeur' : 'Vendre'}</span>
            </Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative hidden h-9 w-9 text-foreground/75 hover:bg-secondary hover:text-foreground sm:inline-flex"
            aria-label="Messages"
            title="Messages"
          >
            <Link href="/messages">
              <SmsMessageIcon
                size={19}
                accent={pathname.startsWith('/messages') ? 'var(--accent)' : undefined}
                aria-hidden="true"
              />
              {mounted && <CountBadge value={unreadMessages} />}
            </Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative hidden h-9 w-9 text-foreground/75 hover:bg-secondary hover:text-foreground sm:inline-flex"
            aria-label="Favoris"
            title="Favoris"
          >
            <Link href="/favoris">
              <HeartOrganIcon
                size={19}
                color={pathname.startsWith('/favoris') ? 'var(--accent)' : undefined}
                fill={pathname.startsWith('/favoris') ? 'var(--accent)' : 'none'}
                aria-hidden="true"
              />
              {mounted && <CountBadge value={favCount} />}
            </Link>
          </Button>

          {mounted && <NotificationsCenter />}

          <Button
            variant="ghost"
            size="icon"
            className="relative h-9 w-9 text-foreground/75 hover:bg-secondary hover:text-foreground"
            aria-label="Panier"
            title="Panier"
            onClick={openCart}
          >
            <ShoppingBagIcon size={19} aria-hidden="true" />
            {mounted && <CountBadge value={cartCount} />}
          </Button>

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="hidden h-9 w-9 text-foreground/75 hover:bg-secondary hover:text-foreground sm:inline-flex"
            aria-label="Mon compte"
            title="Mon compte"
          >
            <Link href={accountHref}>
              <UserProfileIcon
                size={19}
                accent={pathname.startsWith('/compte') ? 'var(--accent)' : undefined}
                aria-hidden="true"
              />
            </Link>
          </Button>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="h-9 w-9 lg:hidden" aria-label="Menu">
                <MenuListIcon size={20} aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 border-r border-border bg-card">
              <SheetTitle className="flex items-center">
                <BrandMark />
              </SheetTitle>
              <nav className="mt-6 flex flex-col gap-1" aria-label="Menu mobile">
                <Link
                  href={sellHref}
                  onClick={() => setMenuOpen(false)}
                  className="mb-3 inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-3 py-2.5 text-sm font-medium text-accent-foreground"
                >
                  <PlusAddIcon size={17} bold aria-hidden="true" />
                  {sellLabel}
                </Link>
                <Link
                  href="/catalogue"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Catalogue
                </Link>
                <Link
                  href="/messages"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  <span>Messages</span>
                  {mounted && unreadMessages > 0 && (
                    <span className="rounded-full bg-accent px-2 py-0.5 font-mono text-[11px] font-semibold text-accent-foreground tabular-nums">
                      {unreadMessages}
                    </span>
                  )}
                </Link>
                <Link
                  href="/favoris"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Favoris
                </Link>
                <Link
                  href="/suivi"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Suivi de commande
                </Link>
                <Link
                  href="/comment-ca-marche"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Comment ça marche
                </Link>
                <Link
                  href={accountHref}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  {mounted && authStatus === 'authenticated' ? 'Mon compte' : 'Connexion'}
                </Link>
                {mounted && adminFlag && (
                  <Link
                    href="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                  >
                    <ShieldPolicyIcon size={17} accent="var(--accent)" aria-hidden="true" />
                    Administration
                  </Link>
                )}
              </nav>
              <div className="mt-6 border-t border-border pt-4">
                <CurrencySelector className="w-full border-border" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Inline search on mobile directly under top bar */}
      <div className="border-t border-border bg-card px-4 py-2 md:hidden">
        <HeaderSearch compact />
      </div>

      {/* Compact category & utility rail on desktop */}
      <div className="hidden border-t border-border bg-background/70 md:block">
        <div className="container-page flex h-10 items-center justify-between gap-4">
          <nav
            className="no-scrollbar flex min-w-0 items-center gap-1 overflow-x-auto"
            aria-label="Catégories principales"
          >
            <Link
              href="/catalogue"
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                pathname === '/catalogue'
                  ? 'bg-card text-foreground shadow-xs ring-1 ring-border'
                  : 'text-muted-foreground hover:bg-card hover:text-foreground',
              )}
            >
              <GridViewIcon size={15} accent="var(--accent)" aria-hidden="true" />
              Tout
            </Link>
            {headerCats.map((cat) => {
              const Icon = cat.icon
              return (
                <Link
                  key={cat.slug}
                  href={`/catalogue?cat=${encodeURIComponent(cat.slug)}`}
                  className="group inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-foreground/80 transition-colors hover:bg-card hover:text-foreground"
                >
                  <Icon
                    size={15}
                    accent="var(--accent)"
                    className="text-muted-foreground transition-colors group-hover:text-foreground"
                    aria-hidden="true"
                  />
                  {cat.shortLabel}
                </Link>
              )
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-3 text-xs text-muted-foreground">
            <Link
              href="/comment-ca-marche"
              className={cn(
                'transition-colors hover:text-foreground',
                pathname === '/comment-ca-marche' && 'font-medium text-foreground',
              )}
            >
              Fonctionnement
            </Link>
            <Link
              href="/suivi"
              className={cn(
                'transition-colors hover:text-foreground',
                pathname === '/suivi' && 'font-medium text-foreground',
              )}
            >
              Suivi
            </Link>
            {mounted && adminFlag && primaryRole !== 'buyer' && (
              <Link href="/admin" className="font-medium text-accent hover:underline">
                Admin
              </Link>
            )}
            <span className="h-3.5 w-px bg-border" aria-hidden="true" />
            <CurrencySelector className="h-7 w-[78px] text-xs" />
          </div>
        </div>
      </div>
    </header>
  )
}
