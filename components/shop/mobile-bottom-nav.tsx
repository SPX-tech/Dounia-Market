'use client'

import { useSyncExternalStore } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  GridViewIcon,
  HomeIcon,
  PlusAddIcon,
  SmsMessageIcon,
  UserProfileIcon,
} from '@/components/icons'
import { cn } from '@/lib/utils'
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

export function MobileBottomNav() {
  const pathname = usePathname()
  const mounted = useMounted()
  const authStatus = useAuth((s) => s.status)
  const sellerFlag = useAuth((s) => s.isSeller())
  const unreadMessages = useNotifications((s) =>
    s.items.filter(
      (n) => (n.kind === 'message' || n.kind === 'offer') && !s.readIds.includes(n.id),
    ).length,
  )

  const sellHref = mounted && sellerFlag ? '/vendeur/produits/nouveau' : '/devenir-vendeur'
  const accountHref = mounted && authStatus === 'authenticated' ? '/compte' : '/auth/login'

  const items = [
    { href: '/', label: 'Accueil', icon: HomeIcon, match: (p: string) => p === '/' },
    {
      href: '/catalogue',
      label: 'Catalogue',
      icon: GridViewIcon,
      match: (p: string) => p.startsWith('/catalogue') || p.startsWith('/categories') || p.startsWith('/produit'),
    },
    {
      href: sellHref,
      label: 'Vendre',
      icon: PlusAddIcon,
      primary: true,
      match: (p: string) => p.startsWith('/devenir-vendeur') || p.startsWith('/vendeur'),
    },
    {
      href: '/messages',
      label: 'Messages',
      icon: SmsMessageIcon,
      badge: mounted ? unreadMessages : 0,
      match: (p: string) => p.startsWith('/messages'),
    },
    {
      href: accountHref,
      label: 'Compte',
      icon: UserProfileIcon,
      match: (p: string) => p.startsWith('/compte') || p.startsWith('/auth') || p.startsWith('/favoris'),
    },
  ]

  return (
    <nav
      aria-label="Navigation mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur-md md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <ul className="grid h-16 grid-cols-5 items-stretch">
        {items.map((item) => {
          const Icon = item.icon
          const active = item.match(pathname)
          return (
            <li key={item.label} className="flex">
              <Link
                href={item.href}
                prefetch={
                  item.href.startsWith('/messages') ||
                  item.href.startsWith('/compte') ||
                  item.href.startsWith('/vendeur') ||
                  item.href.startsWith('/auth')
                    ? false
                    : undefined
                }
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex w-full flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors active:scale-95',
                  item.primary
                    ? 'text-accent'
                    : active
                      ? 'text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span className="relative inline-flex h-6 w-6 items-center justify-center">
                  {item.primary ? (
                    <PlusAddIcon size={22} bold accent="var(--accent)" aria-hidden="true" />
                  ) : (
                    <Icon
                      size={20}
                      accent={active ? 'var(--accent)' : undefined}
                      aria-hidden="true"
                    />
                  )}
                  {Boolean(item.badge && item.badge > 0) && (
                    <span className="absolute -right-2 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[10px] font-semibold text-accent-foreground tabular-nums">
                      {item.badge! > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </span>
                <span className={cn('leading-none', active && 'font-semibold')}>{item.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
