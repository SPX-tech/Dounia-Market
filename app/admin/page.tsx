'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Users,
  Package,
  ShieldAlert,
  Scale,
  BadgeCheck,
  CreditCard,
  Banknote,
  ArrowRight,
  ScrollText,
} from '@/components/icons'
import { useAuth } from '@/stores/auth'
import { v2Admin } from '@/lib/v2/client'
import type { AuditLogEntry, DashboardStats } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  StatCard,
  formatDate,
  shortId,
} from '@/components/admin/admin-kit'
import { Button } from '@/components/ui/button'

export default function AdminOverview() {
  const authStatus = useAuth((s) => s.status)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    Promise.allSettled([v2Admin.dashboard(), v2Admin.listAuditLogs({ limit: 15 })])
      .then(([dashRes, logsRes]) => {
        if (!active) return
        if (dashRes.status === 'fulfilled') {
          setStats(dashRes.value)
        }
        if (logsRes.status === 'fulfilled') {
          setLogs(logsRes.value.audit_logs ?? [])
        }
        if (dashRes.status === 'rejected' && logsRes.status === 'rejected') {
          setError(true)
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [authStatus])

  return (
    <div className="space-y-8">
      <PageHeader
        title="Vue d'ensemble"
        subtitle="Pilotage en temps réel de la marketplace Dounia Market v2."
        action={
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link href="/admin/finances">Finances & Litiges</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/equipe">Vendeurs & Signalements</Link>
            </Button>
          </div>
        }
      />

      {loading ? (
        <LoadingRows rows={4} />
      ) : error ? (
        <EmptyState
          title="Données indisponibles"
          hint="Impossible de charger les indicateurs administrateur pour le moment."
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Utilisateurs"
              value={stats?.users_count ?? 0}
              hint="Comptes enregistrés"
              icon={<Users className="h-5 w-5" />}
            />
            <StatCard
              label="Annonces actives"
              value={stats?.active_listings_count ?? 0}
              hint="Catalogue publié"
              icon={<Package className="h-5 w-5" />}
            />
            <StatCard
              label="Signalements ouverts"
              value={stats?.open_reports_count ?? 0}
              hint="A traiter dans Vendeurs & Signalements"
              icon={<ShieldAlert className="h-5 w-5" />}
            />
            <StatCard
              label="Litiges séquestre"
              value={stats?.disputed_escrows_count ?? 0}
              hint="En attente d'arbitrage"
              icon={<Scale className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Demandes palier vendeur"
              value={stats?.pending_seller_upgrades_count ?? 0}
              hint="Dossiers KYC en attente"
              icon={<BadgeCheck className="h-5 w-5" />}
            />
            <StatCard
              label="Paiements manuels"
              value={stats?.pending_manual_payments_count ?? 0}
              hint="Commandes à confirmer"
              icon={<CreditCard className="h-5 w-5" />}
            />
            <StatCard
              label="Retraits manuels"
              value={stats?.pending_manual_payouts_count ?? 0}
              hint="Versements vendeurs en attente"
              icon={<Banknote className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: '/admin/commandes', title: 'Commandes & Paiements', desc: 'Confirmer un paiement ou litige' },
              { href: '/admin/finances', title: 'Finances & Audit', desc: 'Retraits, séquestres et journal' },
              { href: '/admin/equipe', title: 'Vendeurs & Signalements', desc: 'Valider KYC et trier les abus' },
              { href: '/admin/stocks', title: 'Catalogue & Catégories', desc: 'Modérer annonces et catégories' },
            ].map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className="group flex items-center justify-between rounded-xl border border-border bg-card p-4 shadow-soft transition-colors hover:border-accent/40"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">{card.title}</p>
                  <p className="text-xs text-muted-foreground">{card.desc}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
              </Link>
            ))}
          </div>

          <section className="overflow-hidden rounded-xl border border-border bg-card shadow-soft">
            <div className="flex items-center justify-between border-b border-border p-5">
              <div className="flex items-center gap-2">
                <ScrollText className="h-4 w-4 text-accent" />
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    Journal d'audit récent
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    15 dernières actions sensibles enregistrées
                  </p>
                </div>
              </div>
              <Link
                href="/admin/finances"
                className="text-xs font-semibold text-accent hover:underline"
              >
                Ouvrir le journal complet
              </Link>
            </div>

            {logs.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="Aucune entrée d'audit"
                  hint="Les confirmations de paiement, arbitrages et modérations apparaîtront ici."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-border bg-secondary/40 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Action</th>
                      <th className="px-4 py-3 font-medium">Acteur</th>
                      <th className="px-4 py-3 font-medium">Ressource</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {logs.map((entry) => (
                      <tr key={entry.id} className="hover:bg-secondary/20">
                        <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(entry.created_at)}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-foreground">
                          {entry.action}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {entry.actor_role || 'system'}
                          </span>
                          {entry.actor_id ? ` (${shortId(entry.actor_id)})` : ''}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                          {entry.resource_type}
                          {entry.resource_id ? `: ${shortId(entry.resource_id)}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
