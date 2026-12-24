'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import {
  ArrowLeft,
  CheckCircle2,
  Laptop,
  Loader2,
  LogOut,
  ShieldCheck,
  Trash2,
} from '@/components/icons'
import { toast } from 'sonner'
import { v2Auth } from '@/lib/v2/client'
import type { Session } from '@/lib/v2/types'
import { useAuth } from '@/stores/auth'
import { formatDateFr } from '@/components/shop/v2-labels'
import { Badge } from '@/components/ui/badge'
import { PasswordForm } from '@/components/shop/password-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'

type FormValues = {
  display_name: string
  avatar_url: string
}

export default function ProfilPage() {
  const user = useAuth((s) => s.user)
  const status = useAuth((s) => s.status)
  const updateProfile = useAuth((s) => s.updateProfile)
  const logoutAll = useAuth((s) => s.logoutAll)

  const [saving, setSaving] = useState(false)
  const [sessions, setSessions] = useState<Session[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [loggingOutAll, setLoggingOutAll] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<FormValues>({
    defaultValues: { display_name: '', avatar_url: '' },
  })

  useEffect(() => {
    if (user) {
      reset({
        display_name: user.display_name || '',
        avatar_url: user.avatar_url || '',
      })
    }
  }, [user, reset])

  useEffect(() => {
    if (status !== 'authenticated') return
    let active = true
    v2Auth
      .listSessions()
      .then((res) => {
        if (active) setSessions(res.sessions ?? [])
      })
      .catch(() => {
        if (active) setSessions([])
      })
      .finally(() => {
        if (active) setSessionsLoading(false)
      })
    return () => {
      active = false
    }
  }, [status])

  async function onSubmit(values: FormValues) {
    setSaving(true)
    const res = await updateProfile({
      display_name: values.display_name.trim(),
      avatar_url: values.avatar_url.trim() || undefined,
    })
    setSaving(false)
    if (res.success) {
      toast.success('Profil mis à jour')
      reset(values)
    } else {
      toast.error(res.error || 'La mise à jour a échoué')
    }
  }

  async function handleRevokeSession(sessionId: string) {
    setRevokingId(sessionId)
    try {
      await v2Auth.revokeSession(sessionId)
      setSessions((prev) => prev.filter((s) => s.id !== sessionId))
      toast.success('Session révoquée')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Révocation impossible')
    } finally {
      setRevokingId(null)
    }
  }

  async function handleLogoutAll() {
    setLoggingOutAll(true)
    const res = await logoutAll()
    setLoggingOutAll(false)
    if (res.success) {
      toast.success(`Toutes les sessions ont été fermées (${res.revokedCount ?? 0}).`)
      window.location.assign('/auth/login')
    } else {
      toast.error(res.error || 'Déconnexion globale impossible.')
    }
  }

  const loading = status === 'idle' || status === 'loading' || !user

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-2xl space-y-8">
        <div>
          <Link
            href="/compte"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Mon compte
          </Link>
          <h1 className="mt-3 font-sans text-3xl font-semibold tracking-[-0.025em]">
            Profil et sécurité
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Modifiez vos informations et gérez vos appareils connectés.
          </p>
        </div>

        {loading ? (
          <div className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-5 rounded-2xl border border-border bg-card p-6"
            >
              <h2 className="font-sans text-lg font-semibold">Informations personnelles</h2>

              <div className="space-y-1.5">
                <Label htmlFor="display_name">Nom affiché</Label>
                <Input
                  id="display_name"
                  {...register('display_name', { required: 'Le nom est requis' })}
                  aria-invalid={!!errors.display_name}
                />
                {errors.display_name && (
                  <p className="text-sm font-medium text-destructive">
                    {errors.display_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="avatar_url">URL de photo de profil (optionnel)</Label>
                <Input
                  id="avatar_url"
                  type="url"
                  {...register('avatar_url')}
                  placeholder="https://..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="email">E-mail</Label>
                    {user.email_verified_at && (
                      <Badge className="border border-emerald-500/20 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="mr-1 h-2.5 w-2.5" aria-hidden="true" />
                        Vérifié
                      </Badge>
                    )}
                  </div>
                  <Input
                    id="email"
                    value={user.email || 'Non renseigné'}
                    readOnly
                    disabled
                    className="bg-muted/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="phone">Téléphone</Label>
                    {user.phone_verified_at && (
                      <Badge className="border border-emerald-500/20 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="mr-1 h-2.5 w-2.5" aria-hidden="true" />
                        Vérifié
                      </Badge>
                    )}
                  </div>
                  <Input
                    id="phone"
                    value={user.phone || 'Non renseigné'}
                    readOnly
                    disabled
                    className="bg-muted/50"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={saving || !isDirty}>
                  {saving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Enregistrement
                    </>
                  ) : (
                    'Enregistrer'
                  )}
                </Button>
              </div>
            </form>

            <PasswordForm onChanged={() => setSessions((prev) => prev.filter((s) => s.is_current))} />

            {/* Active Sessions */}
            <section className="rounded-2xl border border-border bg-card p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="font-sans text-lg font-semibold">Sessions actives</h2>
                    <p className="text-xs text-muted-foreground">
                      Révoquez tout appareil que vous ne reconnaissez pas.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleLogoutAll}
                  disabled={loggingOutAll}
                >
                  {loggingOutAll ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Tout déconnecter
                </Button>
              </div>

              <div className="mt-5 space-y-3">
                {sessionsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-16 rounded-xl" />
                    <Skeleton className="h-16 rounded-xl" />
                  </div>
                ) : sessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucune session active trouvée.</p>
                ) : (
                  sessions.map((session) => (
                    <div
                      key={session.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F6F7F5] p-4 dark:bg-secondary/50"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-muted-foreground">
                          <Laptop className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold">
                              {session.device_label || 'Appareil web'}
                            </p>
                            {session.is_current && (
                              <Badge variant="secondary" className="text-[10px]">
                                Session actuelle
                              </Badge>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-muted-foreground">
                            {[
                              session.ip_address,
                              `Dernière activité: ${formatDateFr(session.last_used_at, true)}`,
                            ]
                              .filter(Boolean)
                              .join(' - ')}
                          </p>
                        </div>
                      </div>
                      {!session.is_current && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          disabled={revokingId === session.id}
                          onClick={() => handleRevokeSession(session.id)}
                        >
                          {revokingId === session.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          )}
                          Révoquer
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  )
}
