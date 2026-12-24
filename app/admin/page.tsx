'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  Users,
  Package,
  Flag,
  Scale,
  BadgeCheck,
  CreditCard,
  Banknote,
  ArrowRight,
  ScrollText,
  RefreshCw,
  RotateCcw,
  Undo2,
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
  getActorLabel,
  getAuditActionLabel,
  getResourceLabel,
  shortId,
} from '@/components/admin/admin-kit'
import { Button } from '@/components/ui/button'

export default function AdminOverview() {
  const authStatus = useAuth((s) => s.status)
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [logs, setLogs] = useState<AuditLogEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  const load = async () => {
    setLoading(true)
    setError(false)
    const [dashRes, logsRes] = await Promise.allSettled([
      v2Admin.dashboard(),
      v2Admin.listAuditLogs({ limit: 15 }),
    ])
    if (dashRes.status === 'fulfilled') setStats(dashRes.value)
    if (logsRes.status === 'fulfilled') setLogs(logsRes.value.audit_logs ?? [])
    if (dashRes.status === 'rejected' && logsRes.status === 'rejected') {
      setError(true)
    }
    setLoading(false)
  }

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true

    Promise.allSettled([v2Admin.dashboard(), v2Admin.listAuditLogs({ limit: 15 })])
      .then(([dashRes, logsRes]) => {
        if (!active) return
        if (dashRes.status === 'fulfilled') setStats(dashRes.value)
        if (logsRes.status === 'fulfilled') setLogs(logsRes.value.audit_logs ?? [])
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
        subtitle="Ce qui attend une action, puis l'activité du site."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={loading} className="gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Actualiser
            </Button>
            <Button asChild size="sm">
              <Link href="/admin/vendeurs">Vendeurs à vérifier</Link>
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
              href="/admin/clients"
              label="Comptes"
              value={stats?.users_count ?? 0}
              hint="Acheteurs et vendeurs"
              icon={<Users className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              href="/admin/stocks"
              label="Annonces actives"
              value={stats?.active_listings_count ?? 0}
              hint="Voir les annonces"
              icon={<Package className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              href="/admin/signalements"
              label="Signalements ouverts"
              value={stats?.open_reports_count ?? 0}
              hint="À examiner"
              tone={(stats?.open_reports_count ?? 0) > 0 ? 'warn' : 'default'}
              icon={<Flag className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              href="/admin/finances"
              label="Litiges ouverts"
              value={stats?.disputed_escrows_count ?? 0}
              hint="À trancher"
              tone={(stats?.disputed_escrows_count ?? 0) > 0 ? 'danger' : 'default'}
              icon={<Scale className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              href="/admin/vendeurs"
              label="Vendeurs à vérifier"
              value={stats?.pending_seller_upgrades_count ?? 0}
              hint="Demandes de vérification"
              tone={(stats?.pending_seller_upgrades_count ?? 0) > 0 ? 'warn' : 'default'}
              icon={<BadgeCheck className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              href="/admin/commandes"
              label="Paiements à vérifier"
              value={stats?.pending_manual_payments_count ?? 0}
              hint="Transferts à retrouver sur vos comptes"
              tone={(stats?.pending_manual_payments_count ?? 0) > 0 ? 'warn' : 'default'}
              icon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              href="/admin/finances?tab=payouts"
              label="Retraits"
              value={stats?.pending_manual_payouts_count ?? 0}
              hint="À envoyer aux vendeurs"
              tone={(stats?.pending_manual_payouts_count ?? 0) > 0 ? 'warn' : 'default'}
              icon={<Banknote className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              href="/admin/finances?tab=returns"
              label="Retours en cours"
              value={stats?.open_returns_count ?? 0}
              hint="À suivre entre acheteur et vendeur"
              icon={<Undo2 className="h-4 w-4" aria-hidden="true" />}
            />
            <StatCard
              href="/admin/finances?tab=refunds"
              label="Remboursements"
              value={stats?.refunds_due_count ?? 0}
              hint="À envoyer aux acheteurs"
              tone={(stats?.refunds_due_count ?? 0) > 0 ? 'warn' : 'default'}
              icon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { href: '/admin/clients', title: 'Clients', desc: 'Fiche 360, statuts et rôles' },
              { href: '/admin/vendeurs', title: 'Vendeurs', desc: 'Demandes de vérification' },
              { href: '/admin/commandes', title: 'Commandes et paiements', desc: 'File manuelle en un clic' },
              { href: '/admin/finances', title: 'Litiges et retraits', desc: 'Litiges à trancher, retraits à verser' },
            ].map((card) => (
              <Link
                key={card.href}
                href={card.href}
                className="group flex items-center justify-between rounded-2xl border border-border/70 bg-card px-4 py-4 transition-colors hover:bg-[#F6F7F5] dark:hover:bg-secondary/50"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">{card.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{card.desc}</p>
                </div>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>

          <section className="overflow-hidden rounded-2xl border border-border bg-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
                  <ScrollText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-sans text-[15px] font-semibold text-foreground">
                    Dernières décisions
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Paiements, litiges, retraits et comptes
                  </p>
                </div>
              </div>
              <Link
                href="/admin/finances?tab=audit"
                className="text-xs font-semibold text-accent hover:underline"
              >
                Tout voir
              </Link>
            </div>

            {logs.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  title="Aucune décision pour le moment"
                  hint="Les décisions de l'équipe apparaîtront ici."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-border bg-[#F6F7F5] text-[11px] uppercase tracking-wider text-muted-foreground dark:bg-secondary/50">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Action</th>
                      <th className="px-4 py-3 font-medium">Acteur</th>
                      <th className="px-4 py-3 font-medium">Ressource</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {logs.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[#F6F7F5]/60 dark:hover:bg-secondary/30">
                        <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                          {formatDate(entry.created_at)}
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-foreground">
                          {getAuditActionLabel(entry.action)}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {getActorLabel(entry.actor_role)}
                          </span>
                          {entry.actor_id ? ` (${shortId(entry.actor_id)})` : ''}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {getResourceLabel(entry.resource_type)}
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
