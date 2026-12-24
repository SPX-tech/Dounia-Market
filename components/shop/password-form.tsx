'use client'

import { useState } from 'react'
import { KeyRound, Loader2 } from '@/components/icons'
import { toast } from 'sonner'
import { V2ApiError, v2Auth } from '@/lib/v2/client'
import { useCodeChannels } from '@/lib/v2/use-code-channels'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function PasswordForm({ onChanged }: { onChanged: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const codeChannels = useCodeChannels()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    try {
      const res = await v2Auth.changePassword({
        current_password: current || undefined,
        new_password: next,
      })
      setCurrent('')
      setNext('')
      toast.success('Mot de passe modifié', {
        description: res.closed_sessions > 0 ? 'Vos autres appareils ont été déconnectés.' : undefined,
      })
      onChanged()
    } catch (err) {
      const status = err instanceof V2ApiError ? err.status : 0
      setError(
        status === 403
          ? current
            ? 'Le mot de passe actuel est incorrect.'
            : codeChannels.length > 0
              ? 'Saisissez votre mot de passe actuel, ou reconnectez-vous avec un code.'
              : 'Saisissez votre mot de passe actuel.'
          : status === 429
            ? "Trop d'essais. Réessayez dans 15 minutes."
            : "Le mot de passe n'a pas pu être modifié.",
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
          <KeyRound className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-sans text-lg font-semibold">Mot de passe</h2>
          <p className="text-xs text-muted-foreground">
            Vos autres appareils seront déconnectés après le changement.
          </p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="current-password">Mot de passe actuel</Label>
          <Input
            id="current-password"
            type="password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="new-password">Nouveau mot de passe</Label>
          <Input
            id="new-password"
            type="password"
            required
            minLength={8}
            maxLength={128}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            placeholder="8 caractères minimum"
            autoComplete="new-password"
          />
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <div className="flex justify-end">
        <Button type="submit" disabled={saving || next.length < 8}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Changer le mot de passe
        </Button>
      </div>
    </form>
  )
}
