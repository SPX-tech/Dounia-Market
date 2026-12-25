'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Loader2, Trash2 } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { v2Suggest } from '@/lib/v2/client'

export function SuggestionsSetting() {
  const [enabled, setEnabled] = useState<boolean | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState<'setting' | 'erasing' | null>(null)

  useEffect(() => {
    let active = true
    v2Suggest
      .forMe(1)
      .then((res) => {
        if (active) setEnabled(res.basis !== 'off')
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  async function change(next: boolean) {
    setBusy('setting')
    try {
      await v2Suggest.setEnabled(next)
      setEnabled(next)
      toast.success(next ? 'Suggestions activées' : 'Suggestions désactivées, historique effacé')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Le réglage n'a pas pu être changé.")
    } finally {
      setBusy(null)
    }
  }

  async function erase() {
    setBusy('erasing')
    try {
      await v2Suggest.eraseHistory()
      toast.success('Historique effacé')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "L'historique n'a pas pu être effacé.")
    } finally {
      setBusy(null)
    }
  }

  return (
    <section id="suggestions" className="scroll-mt-24 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Label htmlFor="suggestions-enabled" className="font-sans text-lg font-semibold">
            Suggestions
          </Label>
          <p id="suggestions-help" className="mt-0.5 text-sm text-muted-foreground">
            Nous retenons pendant 90 jours les annonces que vous ouvrez et vos recherches, pour vous en proposer d&apos;autres.
            Si vous désactivez, nous effaçons tout.
          </p>
        </div>
        {enabled === null ? (
          !failed && <Skeleton className="mt-1.5 h-5 w-8 rounded-full" />
        ) : (
          <Switch
            id="suggestions-enabled"
            aria-describedby="suggestions-help"
            className="mt-1.5"
            checked={enabled}
            disabled={busy !== null}
            onCheckedChange={change}
          />
        )}
      </div>
      {failed && <p className="mt-3 text-sm text-destructive">Ce réglage n&apos;a pas pu être chargé. Rechargez la page.</p>}
      {enabled && (
        <Button type="button" variant="outline" size="sm" className="mt-4" onClick={erase} disabled={busy !== null}>
          {busy === 'erasing' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Effacer mon historique
        </Button>
      )}
    </section>
  )
}
