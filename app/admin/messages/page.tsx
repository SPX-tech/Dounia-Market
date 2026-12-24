'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2 } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { v2Admin } from '@/lib/v2/client'
import type { SupportMessage } from '@/lib/v2/types'
import {
  EmptyState,
  LoadingRows,
  PageHeader,
  formatDate,
  getErrorMessage,
} from '@/components/admin/admin-kit'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

const PAGE_SIZE = 50

function replyLink(m: SupportMessage): string | null {
  if (m.contact.includes('@')) {
    return `mailto:${encodeURIComponent(m.contact)}?subject=${encodeURIComponent(`Re: ${m.subject}`)}`
  }
  const phone = m.contact.replace(/[^\d+]/g, '')
  return phone.length >= 8 ? `tel:${phone}` : null
}

export default function AdminMessagesPage() {
  const authStatus = useAuth((s) => s.status)
  const [status, setStatus] = useState<'open' | 'closed'>('open')
  const [messages, setMessages] = useState<SupportMessage[]>([])
  const [openCount, setOpenCount] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState('')

  const load = useCallback(async (which: 'open' | 'closed', offset: number) => {
    try {
      const res = await v2Admin.listSupportMessages({ status: which, limit: PAGE_SIZE, offset })
      const page = res.messages ?? []
      setMessages((prev) => (offset === 0 ? page : [...prev, ...page]))
      setHasMore(page.length === PAGE_SIZE)
      setOpenCount(res.open_count)
      setError('')
    } catch (err) {
      setError(getErrorMessage(err, 'Impossible de charger les messages.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the state changes after the answer
    void load(status, 0)
  }, [authStatus, status, load])

  const setClosed = async (m: SupportMessage, closed: boolean) => {
    setSavingId(m.id)
    try {
      await v2Admin.setSupportMessageClosed(m.id, closed)
      await load(status, 0)
    } catch (err) {
      toast.error(getErrorMessage(err, "Le message n'a pas pu être mis à jour."))
    } finally {
      setSavingId('')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Messages" subtitle="Ce que les visiteurs écrivent depuis la page Contact." />

      <Tabs
        value={status}
        onValueChange={(v) => {
          setLoading(true)
          setMessages([])
          setStatus(v === 'closed' ? 'closed' : 'open')
        }}
      >
        <TabsList>
          <TabsTrigger value="open">À traiter ({openCount})</TabsTrigger>
          <TabsTrigger value="closed">Traités</TabsTrigger>
        </TabsList>
      </Tabs>

      {loading ? (
        <LoadingRows rows={4} />
      ) : error ? (
        <EmptyState
          title="Messages indisponibles"
          hint={error}
          action={
            <Button variant="outline" size="sm" onClick={() => void load(status, 0)}>
              Réessayer
            </Button>
          }
        />
      ) : messages.length === 0 ? (
        <EmptyState
          title={status === 'open' ? 'Aucun message à traiter' : 'Aucun message traité'}
        />
      ) : (
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {messages.map((m) => {
            const href = replyLink(m)
            return (
              <li key={m.id} className="p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 className="font-semibold break-words">{m.subject}</h2>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {formatDate(m.created_at)}
                  </p>
                </div>
                <p className="mt-1 text-sm break-all text-muted-foreground">
                  {m.name}, {m.contact}
                  {m.user_id ? '' : ' (sans compte)'}
                </p>
                <p className="mt-3 max-w-[75ch] text-sm leading-relaxed break-words whitespace-pre-wrap">
                  {m.body}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {href && (
                    <Button asChild size="sm">
                      <a href={href}>{href.startsWith('tel:') ? 'Appeler' : 'Répondre'}</a>
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={savingId === m.id}
                    onClick={() => void setClosed(m, status === 'open')}
                  >
                    {savingId === m.id && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                    {status === 'open' ? 'Marquer comme traité' : 'Remettre à traiter'}
                  </Button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {!loading && !error && hasMore && (
        <Button variant="outline" onClick={() => void load(status, messages.length)}>
          Voir plus
        </Button>
      )}
    </div>
  )
}
