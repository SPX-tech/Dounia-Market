'use client'

import { useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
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

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/92 backdrop-blur-md">
      <div className="container-page flex h-14 items-center gap-3 md:h-[68px] lg:gap-6">
        <Link href="/" className="flex shrink-0 items-center" aria-label="Dounia Market, accueil">
          <BrandMark />
        </Link>

        <div className="hidden min-w-0 flex-1 justify-center md:flex">
          <HeaderSearch className="max-w-[640px]" />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <div className="hidden lg:flex">
            <CurrencySelector className="h-9 w-[76px] rounded-full text-xs text-muted-foreground hover:bg-secondary hover:text-foreground" />
          </div>

          <Button
            asChild
            variant="ghost"
            size="icon"
            className="relative hidden h-9 w-9 rounded-full text-foreground/80 hover:bg-secondary hover:text-foreground sm:inline-flex"
            aria-label="Messages"
            title="Messages"
          >
            <Link href="/messages" prefetch={false}>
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
            className="relative hidden h-9 w-9 rounded-full text-foreground/80 hover:bg-secondary hover:text-foreground sm:inline-flex"
            aria-label="Favoris"
            title="Favoris"
          >
            <Link href="/favoris" prefetch={false}>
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
            className="relative h-9 w-9 rounded-full text-foreground/80 hover:bg-secondary hover:text-foreground"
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
            className="hidden h-9 w-9 rounded-full text-foreground/80 hover:bg-secondary hover:text-foreground sm:inline-flex"
            aria-label="Mon compte"
            title="Mon compte"
          >
            <Link href={accountHref} prefetch={false}>
              <UserProfileIcon
                size={19}
                accent={pathname.startsWith('/compte') ? 'var(--accent)' : undefined}
                aria-hidden="true"
              />
            </Link>
          </Button>

          {mounted && adminFlag && primaryRole !== 'buyer' && (
            <Link
              href="/admin"
              prefetch={false}
              className="hidden rounded-full px-3 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-accent/10 lg:inline-flex"
            >
              Admin
            </Link>
          )}

          <Button
            asChild
            size="sm"
            className={cn(
              'ml-1.5 hidden h-9 rounded-full px-4 text-[13px] font-medium sm:inline-flex',
              mounted && sellerFlag
                ? 'bg-foreground text-background hover:bg-foreground/90'
                : 'bg-accent text-accent-foreground hover:bg-accent/90',
            )}
          >
            <Link href={sellHref}>
              <PlusAddIcon size={15} bold aria-hidden="true" />
              <span className="hidden xl:inline">{sellLabel}</span>
              <span className="xl:hidden">{mounted && sellerFlag ? 'Vendeur' : 'Vendre'}</span>
            </Link>
          </Button>

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full lg:hidden"
                aria-label="Menu"
              >
                <MenuListIcon size={20} aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[296px] max-w-[85vw] gap-0 border-r border-border bg-background p-0">
              <div className="flex items-center border-b border-border/70 px-5 py-4 pr-12">
                <SheetTitle className="flex items-center">
                  <BrandMark />
                </SheetTitle>
              </div>
              <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-5 py-5" aria-label="Menu mobile">
                <Link
                  href={sellHref}
                  onClick={() => setMenuOpen(false)}
                  className="mb-3 inline-flex items-center justify-center gap-2 rounded-full bg-accent px-4 py-2.5 text-sm font-medium text-accent-foreground"
                >
                  <PlusAddIcon size={16} bold aria-hidden="true" />
                  {sellLabel}
                </Link>
                <Link
                  href="/catalogue"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Catalogue
                </Link>
                <Link
                  href="/messages"
                  prefetch={false}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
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
                  prefetch={false}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Favoris
                </Link>
                <Link
                  href="/suivi"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Suivi de commande
                </Link>
                <Link
                  href="/comment-ca-marche"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  Comment ça marche
                </Link>
                <Link
                  href={accountHref}
                  prefetch={false}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                >
                  {mounted && authStatus === 'authenticated' ? 'Mon compte' : 'Connexion'}
                </Link>
                {mounted && adminFlag && (
                  <Link
                    href="/admin"
                    prefetch={false}
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground hover:bg-secondary"
                  >
                    <ShieldPolicyIcon size={17} accent="var(--accent)" aria-hidden="true" />
                    Administration
                  </Link>
                )}
              </nav>
              <div className="mt-auto border-t border-border/70 px-5 py-4">
                <CurrencySelector className="w-full rounded-full bg-secondary px-4" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Inline pill search on mobile */}
      <div className="px-4 pb-3 pt-1 md:hidden">
        <HeaderSearch compact />
      </div>
    </header>
  )
}
