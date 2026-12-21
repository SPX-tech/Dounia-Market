'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ChevronRight,
  Heart,
  LogOut,
  MapPin,
  MessageSquare,
  Package,
  Shield,
  Store,
  User2,
} from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'

export default function ComptePage() {
  const router = useRouter()
  const user = useAuth((s) => s.user)
  const status = useAuth((s) => s.status)
  const sellerFlag = useAuth((s) => s.isSeller())
  const adminFlag = useAuth((s) => s.isAdmin())
  const primaryRole = useAuth((s) => s.primaryRole())
  const logout = useAuth((s) => s.logout)

  async function handleLogout() {
    await logout()
    toast.success('Vous êtes déconnecté')
    router.push('/')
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
      desc: 'Suivi, code PIN de remise, litiges et avis',
    },
    {
      href: '/messages',
      icon: MessageSquare,
      title: 'Messages et offres',
      desc: 'Discussions en direct et négociation de prix',
    },
    {
      href: '/favoris',
      icon: Heart,
      title: 'Mes favoris',
      desc: 'Annonces sauvegardées pour plus tard',
    },
    {
      href: '/compte/profil',
      icon: User2,
      title: 'Profil et sessions',
      desc: 'Informations personnelles et appareils connectés',
    },
    {
      href: '/compte/adresses',
      icon: MapPin,
      title: 'Mes adresses',
      desc: 'Gérez vos adresses de livraison',
    },
    sellerFlag
      ? {
          href: '/vendeur',
          icon: Store,
          title: 'Espace Vendeur',
          desc: 'Annonces, commandes, portefeuille et versements',
        }
      : {
          href: '/devenir-vendeur',
          icon: Store,
          title: 'Vendre sur Dounia',
          desc: 'Activez votre espace vendeur en un clic',
        },
    ...(adminFlag
      ? [
          {
            href: '/admin',
            icon: Shield,
            title: 'Back-office',
            desc: 'Clients, vendeurs, KYC, litiges et paiements',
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
            Gérez vos commandes, vos messages, votre profil et vos sessions actives.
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
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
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
