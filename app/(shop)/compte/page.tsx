'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ChevronRight,
  Heart,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Shield,
  Store,
  Truck,
  User2,
} from '@/components/icons'
import { toast } from 'sonner'
import { v2Deliveries } from '@/lib/v2/client'
import { useAuth } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

export default function ComptePage() {
  const user = useAuth((s) => s.user)
  const status = useAuth((s) => s.status)
  const sellerFlag = useAuth((s) => s.isSeller())
  const adminFlag = useAuth((s) => s.isAdmin())
  const primaryRole = useAuth((s) => s.primaryRole())
  const logout = useAuth((s) => s.logout)

  const [isCourier, setIsCourier] = useState(false)

  useEffect(() => {
    if (status !== 'authenticated') return
    let active = true
    v2Deliveries
      .list()
      .then((list) => active && setIsCourier(list.length > 0))
      .catch((err) => console.error('deliveries', err))
    return () => {
      active = false
    }
  }, [status])

  async function handleLogout() {
    await logout()
    toast.success('Vous êtes déconnecté')
    window.location.assign('/')
  }

  if (status === 'idle' || status === 'loading' || (!user && status !== 'guest')) {
    return (
      <div className="container-page py-10 md:py-14">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="mt-3 h-5 w-80" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  const greetingName = user?.display_name || ''

  const allLinks = [
    {
      href: '/compte/commandes',
      icon: Package,
      title: 'Mes commandes',
      desc: 'Suivi, code PIN, litiges et avis',
    },
    {
      href: '/messages',
      icon: MessageSquare,
      title: 'Messages et offres',
      desc: 'Vos discussions et les prix proposés',
    },
    {
      href: '/favoris',
      icon: Heart,
      title: 'Mes favoris',
      desc: 'Les annonces mises de côté',
    },
    {
      href: '/compte/profil',
      icon: User2,
      title: 'Profil et sécurité',
      desc: 'Nom, mot de passe et appareils connectés',
    },
    {
      href: '/compte/adresses',
      icon: MapPin,
      title: 'Mes adresses',
      desc: 'Où recevoir vos commandes',
    },
    sellerFlag
      ? {
          href: '/vendeur',
          icon: Store,
          title: 'Espace vendeur',
          desc: 'Annonces, ventes et retraits',
        }
      : {
          href: '/devenir-vendeur',
          icon: Store,
          title: 'Vendre un article',
          desc: 'Gratuit et immédiat',
        },
    ...(isCourier
      ? [
          {
            href: '/livreur',
            icon: Truck,
            title: 'Mes livraisons',
            desc: 'Les colis que des vendeurs vous confient',
          },
        ]
      : []),
    ...(adminFlag
      ? [
          {
            href: '/admin',
            icon: Shield,
            title: 'Administration',
            desc: 'Clients, vendeurs, litiges et paiements',
          },
        ]
      : []),
  ]

  const roleLabel =
    primaryRole === 'super_admin'
      ? 'Direction'
      : primaryRole === 'admin'
        ? 'Administrateur'
        : primaryRole === 'seller'
          ? 'Vendeur'
          : 'Acheteur'

  return (
    <div className="container-page py-10 md:py-14">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-sans text-3xl font-semibold tracking-[-0.025em] sm:text-4xl">
              Bonjour{greetingName ? `, ${greetingName}` : ''}
            </h1>
            <Badge variant="secondary" className="rounded-full">
              {roleLabel}
            </Badge>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            Vos achats, vos messages et vos réglages.
          </p>
        </div>
        <Button variant="outline" onClick={handleLogout} className="gap-2 rounded-full">
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Se déconnecter
        </Button>
      </header>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {allLinks.map(({ href, icon: Icon, title, desc }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-4 rounded-2xl bg-[#F6F7F5] p-5 transition-colors hover:bg-[#EEF0EC] dark:bg-secondary/60 dark:hover:bg-secondary"
          >
            <Icon className="h-6 w-6 shrink-0 text-accent" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-foreground">{title}</p>
              <p className="mt-0.5 text-sm text-muted-foreground">{desc}</p>
            </div>
            <ChevronRight
              className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>
    </div>
  )
}
