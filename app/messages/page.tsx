'use client'

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Flag,
  Handshake,
  Loader2,
  MessageSquare,
  Send,
  ShieldAlert,
  ShoppingCart,
  Store,
  Wifi,
  WifiOff,
  X,
} from '@/components/icons'
import { toast } from 'sonner'
import { v2Chat, v2Catalog, v2Trust } from '@/lib/v2/client'
import { formatMinor, parseMajorToMinor } from '@/lib/v2/money'
import type {
  Conversation,
  CurrencyCode,
  ListingDetail,
  Message,
  Offer,
} from '@/lib/v2/types'
import { useAuth } from '@/stores/auth'
import { useCart } from '@/stores/cart'
import { useNotifications } from '@/stores/notifications'
import { SiteHeader } from '@/components/shop/site-header'
import { formatDateFr, formatTimeFr } from '@/components/shop/v2-labels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

function sortAsc(list: Message[]): Message[] {
  return [...list].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
  )
}

function dedupeMessages(list: Message[]): Message[] {
  const seen = new Map<string, Message>()
  for (const m of list) {
    seen.set(m.id, m)
  }
  return sortAsc(Array.from(seen.values()))
}

function inferOfferStateFromMessages(messages: Message[]): Record<string, 'pending' | 'accepted' | 'declined' | 'superseded'> {
  const state: Record<string, 'pending' | 'accepted' | 'declined' | 'superseded'> = {}
  const ordered = sortAsc(messages)
  let acceptedSeen = false
  for (const m of ordered) {
    if (!m.offer_id) continue
    const body = m.body.toLowerCase()
    if (body.startsWith('offer accepted')) {
      state[m.offer_id] = 'accepted'
      acceptedSeen = true
    } else if (body.startsWith('offer declined')) {
      state[m.offer_id] = 'declined'
    } else {
      state[m.offer_id] = 'pending'
    }
  }
  // If any offer was accepted in this conversation, mark older pending offers superseded.
  if (acceptedSeen) {
    for (const [offerId, st] of Object.entries(state)) {
      if (st === 'pending') state[offerId] = 'superseded'
    }
  }
  return state
}

function MessagesContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const initialConvId = searchParams.get('conversation')

  const user = useAuth((s) => s.user)
  const authStatus = useAuth((s) => s.status)
  const sseConnected = useNotifications((s) => s.connected)
  const refreshNotifications = useNotifications((s) => s.refresh)
  const addCartItem = useCart((s) => s.addItem)
  const refreshCart = useCart((s) => s.refresh)

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [convLoading, setConvLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(initialConvId)
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(initialConvId))

  const [rawMessages, setMessages] = useState<Message[]>([])
  const [loadedConvId, setLoadedConvId] = useState<string | null>(null)
  const [hasMore, setHasMore] = useState(false)
  const [nextBefore, setNextBefore] = useState<string | undefined>(undefined)
  const [rawListing, setListing] = useState<ListingDetail | null>(null)
  const [offersById, setOffersById] = useState<Record<string, Offer>>({})

  const messages = useMemo(
    () => (activeId && loadedConvId === activeId ? rawMessages : []),
    [activeId, loadedConvId, rawMessages],
  )
  const msgLoading = Boolean(activeId) && loadedConvId !== activeId

  const [composerText, setComposerText] = useState('')
  const [sendingMsg, setSendingMsg] = useState(false)

  // Offer creation bar
  const [offerAmount, setOfferAmount] = useState('')
  const [offerQty, setOfferQty] = useState(1)
  const [makingOffer, setMakingOffer] = useState(false)

  // Counter offer dialog
  const [counterTargetOfferId, setCounterTargetOfferId] = useState<string | null>(null)
  const [counterAmount, setCounterAmount] = useState('')
  const [counterQty, setCounterQty] = useState(1)
  const [offerActionLoading, setOfferActionLoading] = useState<string | null>(null)

  // Report / Block
  const [reportTargetMsg, setReportTargetMsg] = useState<Message | null>(null)
  const [reportDetails, setReportDetails] = useState('')
  const [reporting, setReporting] = useState(false)
  const [checkoutBusy, setCheckoutBusy] = useState(false)

  const bottomRef = useRef<HTMLDivElement | null>(null)
  const lastHandledEventRef = useRef<string | null>(null)
  const activeIdRef = useRef<string | null>(activeId)

  useEffect(() => {
    activeIdRef.current = activeId
  }, [activeId])

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId],
  )
  const activeListingId = activeConv?.listing_id ?? null
  const listing =
    activeListingId &&
    (rawListing?.id === activeListingId || rawListing?.slug === activeListingId)
      ? rawListing
      : null

  const loadConversations = useCallback(async () => {
    try {
      const res = await v2Chat.listConversations({ limit: 50, offset: 0 })
      const list = res.conversations ?? []
      setConversations(list)
      setActiveId((current) => {
        if (current && list.some((c) => c.id === current)) return current
        if (initialConvId && list.some((c) => c.id === initialConvId)) return initialConvId
        return list[0]?.id ?? null
      })
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Chargement des conversations impossible.')
    } finally {
      setConvLoading(false)
    }
  }, [initialConvId])

  useEffect(() => {
    if (authStatus !== 'authenticated') return
    let active = true
    v2Chat
      .listConversations({ limit: 50, offset: 0 })
      .then((res) => {
        if (!active) return
        const list = res.conversations ?? []
        setConversations(list)
        setActiveId((current) => {
          if (current && list.some((c) => c.id === current)) return current
          if (initialConvId && list.some((c) => c.id === initialConvId)) return initialConvId
          return list[0]?.id ?? null
        })
      })
      .catch((err) => {
        if (active) {
          toast.error(err instanceof Error ? err.message : 'Chargement des conversations impossible.')
        }
      })
      .finally(() => {
        if (active) setConvLoading(false)
      })
    return () => {
      active = false
    }
  }, [authStatus, initialConvId])

  // Load messages when active conversation changes.
  useEffect(() => {
    if (!activeId || authStatus !== 'authenticated') return
    let active = true

    v2Chat
      .listMessages(activeId, { limit: 50 })
      .then((page) => {
        if (!active) return
        setMessages(dedupeMessages(page.messages ?? []))
        setHasMore(page.has_more)
        setNextBefore(page.next_before)
        setLoadedConvId(activeId)
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'auto' }), 40)
      })
      .catch((err) => {
        if (active) {
          setMessages([])
          setHasMore(false)
          setNextBefore(undefined)
          setLoadedConvId(activeId)
          toast.error(err instanceof Error ? err.message : 'Chargement des messages impossible.')
        }
      })

    v2Chat
      .markRead(activeId)
      .then(() => {
        if (!active) return
        void refreshNotifications()
        setConversations((prev) =>
          prev.map((c) => (c.id === activeId ? { ...c, unread_count: 0 } : c)),
        )
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [activeId, authStatus, refreshNotifications])

  // Load active conversation listing details.
  useEffect(() => {
    if (!activeListingId || authStatus !== 'authenticated') return
    let active = true
    v2Catalog
      .getListing(activeListingId)
      .then((res) => {
        if (active) setListing(res)
      })
      .catch(() => {
        if (active) setListing(null)
      })
    return () => {
      active = false
    }
  }, [activeListingId, authStatus])

  // Subscribe to live SSE events from the external useNotifications store.
  useEffect(() => {
    const unsubscribe = useNotifications.subscribe((state, prevState) => {
      const evt = state.lastEvent
      if (!evt || evt === prevState.lastEvent) return

      const key = `${evt.type}:${evt.message?.id ?? evt.offer?.id ?? ''}:${evt.timestamp}`
      if (lastHandledEventRef.current === key) return
      lastHandledEventRef.current = key

      if (evt.offer) {
        const incomingOffer = evt.offer
        setOffersById((prev) => ({ ...prev, [incomingOffer.id]: incomingOffer }))
      }

      const convId =
        evt.conversation_id || evt.message?.conversation_id || evt.offer?.conversation_id

      if (convId && convId === activeIdRef.current && evt.message) {
        const incomingMsg = evt.message
        setMessages((prev) => dedupeMessages([...prev, incomingMsg]))
        v2Chat.markRead(convId).then(refreshNotifications, () => {})
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 40)
      }

      if (evt.type === 'message.created' || evt.type.startsWith('offer.')) {
        void loadConversations()
      }
    })
    return unsubscribe
  }, [loadConversations, refreshNotifications])

  async function loadOlderMessages() {
    if (!activeId || !nextBefore) return
    try {
      const page = await v2Chat.listMessages(activeId, { before: nextBefore, limit: 50 })
      setMessages((prev) => dedupeMessages([...(page.messages ?? []), ...prev]))
      setHasMore(page.has_more)
      setNextBefore(page.next_before)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Chargement impossible.')
    }
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!activeId || !composerText.trim()) return
    setSendingMsg(true)
    try {
      const msg = await v2Chat.sendMessage(activeId, {
        body: composerText.trim(),
        kind: 'text',
      })
      setMessages((prev) => dedupeMessages([...prev, msg]))
      setComposerText('')
      if (msg.redacted) {
        toast.info('Nous avons masqué des coordonnées : avant le paiement, échangez seulement ici.')
      }
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 40)
      void loadConversations()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Envoi du message impossible.')
    } finally {
      setSendingMsg(false)
    }
  }

  async function handleMakeOffer(e: React.FormEvent) {
    e.preventDefault()
    if (!activeId || !offerAmount.trim()) return
    const currency: CurrencyCode = listing?.currency ?? 'XAF'
    let amountMinor: number
    try {
      amountMinor = parseMajorToMinor(offerAmount, currency)
      if (amountMinor <= 0) {
        toast.error("Le montant de l'offre doit être supérieur à 0.")
        return
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Montant invalide.')
      return
    }

    setMakingOffer(true)
    try {
      const res = await v2Chat.makeOffer(activeId, {
        amount_minor: amountMinor,
        currency,
        qty: Math.max(1, offerQty),
      })
      setOffersById((prev) => ({ ...prev, [res.offer.id]: res.offer }))
      setMessages((prev) => dedupeMessages([...prev, res.message]))
      setOfferAmount('')
      toast.success('Offre envoyée')
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 40)
      void loadConversations()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Envoi de l'offre impossible.")
    } finally {
      setMakingOffer(false)
    }
  }

  async function handleAcceptOffer(offerId: string) {
    setOfferActionLoading(offerId)
    try {
      const res = await v2Chat.acceptOffer(offerId)
      setOffersById((prev) => ({ ...prev, [res.offer.id]: res.offer }))
      setMessages((prev) => dedupeMessages([...prev, res.message]))
      toast.success("Offre acceptée. L'article est dans votre panier au prix négocié.")
      void refreshCart()
      void loadConversations()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Impossible d'accepter l'offre.")
    } finally {
      setOfferActionLoading(null)
    }
  }

  async function handleDeclineOffer(offerId: string) {
    setOfferActionLoading(offerId)
    try {
      const res = await v2Chat.declineOffer(offerId)
      setOffersById((prev) => ({ ...prev, [res.offer.id]: res.offer }))
      setMessages((prev) => dedupeMessages([...prev, res.message]))
      toast.success('Offre refusée')
      void loadConversations()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Impossible de refuser.')
    } finally {
      setOfferActionLoading(null)
    }
  }

  async function handleCounterSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!counterTargetOfferId || !counterAmount.trim()) return
    const existingOffer = offersById[counterTargetOfferId]
    const currency: CurrencyCode = existingOffer?.currency ?? listing?.currency ?? 'XAF'
    let amountMinor: number
    try {
      amountMinor = parseMajorToMinor(counterAmount, currency)
      if (amountMinor <= 0) {
        toast.error('Montant invalide.')
        return
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Montant invalide.')
      return
    }

    setOfferActionLoading(counterTargetOfferId)
    try {
      const res = await v2Chat.counterOffer(counterTargetOfferId, {
        amount_minor: amountMinor,
        currency,
        qty: Math.max(1, counterQty),
      })
      setOffersById((prev) => ({ ...prev, [res.offer.id]: res.offer }))
      setMessages((prev) => dedupeMessages([...prev, res.message]))
      setCounterTargetOfferId(null)
      setCounterAmount('')
      toast.success('Contre-offre envoyée')
      void loadConversations()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Contre-offre impossible.')
    } finally {
      setOfferActionLoading(null)
    }
  }

  async function handleProceedWithAcceptedOffer(qtyOverride?: number) {
    if (!activeConv) return
    setCheckoutBusy(true)
    try {
      const alreadyInCart = useCart
        .getState()
        .items.some((i) => i.listingId === activeConv.listing_id)
      if (alreadyInCart) {
        await refreshCart()
        router.push('/checkout')
        return
      }
      if (listing?.variants?.length) {
        toast.info('Choisissez une option. Le prix négocié apparaîtra dans votre panier.')
        router.push(`/produit/${encodeURIComponent(listing.slug || listing.id)}`)
        return
      }
      const itemQty = Math.max(1, qtyOverride ?? 1)
      await addCartItem(
        {
          listingId: activeConv.listing_id,
          sellerId: activeConv.seller_id,
          storeId: listing?.store_id,
          title: listing?.title || activeConv.listing_title || 'Annonce',
          slug: listing?.slug,
          thumbnail: listing?.media?.[0]?.public_url,
          currency: listing?.currency ?? 'XAF',
          listPriceMinor: listing?.price_minor ?? 0,
          unitPriceMinor: listing?.price_minor ?? 0,
          stockQty: listing?.stock_qty,
          listingStatus: listing?.status,
        },
        itemQty,
      )
      router.push('/checkout')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Ajout au panier impossible.')
    } finally {
      setCheckoutBusy(false)
    }
  }

  async function handleBlockUser() {
    if (!activeConv || !user) return
    const otherId = activeConv.buyer_id === user.id ? activeConv.seller_id : activeConv.buyer_id
    try {
      await v2Trust.blockUser(otherId)
      toast.success('Utilisateur bloque')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action impossible.')
    }
  }

  async function handleReportMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!reportTargetMsg) return
    setReporting(true)
    try {
      await v2Trust.createReport({
        target_type: 'message',
        target_id: reportTargetMsg.id,
        reason: 'abuse',
        details: reportDetails.trim() || undefined,
      })
      toast.success('Message signale')
      setReportTargetMsg(null)
      setReportDetails('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Signalement impossible.')
    } finally {
      setReporting(false)
    }
  }

  const inferredStates = useMemo(() => inferOfferStateFromMessages(messages), [messages])
  const latestOfferMsgByOfferId = useMemo(() => {
    const map: Record<string, Message> = {}
    for (const m of messages) {
      if (m.offer_id) map[m.offer_id] = m
    }
    return map
  }, [messages])

  const hasAcceptedOffer = useMemo(() => {
    if (Object.values(inferredStates).includes('accepted')) return true
    return Object.values(offersById).some(
      (o) => o.conversation_id === activeId && o.status === 'accepted',
    )
  }, [inferredStates, offersById, activeId])

  const isBuyerInActiveConv = Boolean(user && activeConv && activeConv.buyer_id === user.id)
  const currency: CurrencyCode = listing?.currency ?? 'XAF'

  return (
    <div className="flex min-h-[100dvh] flex-col bg-background">
      <SiteHeader />

      <main className="container-page flex flex-1 flex-col py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight">Messages et offres</h1>
            <p className="text-xs text-muted-foreground">
              Posez vos questions et négociez le prix avec le vendeur ou l'acheteur.
            </p>
          </div>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium',
              sseConnected
                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                : 'border-border bg-secondary text-muted-foreground',
            )}
          >
            {sseConnected ? (
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {sseConnected ? 'En direct' : 'Synchronisation...'}
          </span>
        </div>

        <div className="grid min-h-[600px] flex-1 overflow-hidden rounded-2xl border border-border bg-card shadow-soft lg:grid-cols-[320px_1fr]">
          {/* Conversations List */}
          <aside
            className={cn(
              'flex flex-col border-r border-border',
              mobileShowThread && 'hidden lg:flex',
            )}
          >
            <div className="border-b border-border px-4 py-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Conversations ({conversations.length})
            </div>

            <div className="flex-1 overflow-y-auto">
              {convLoading || authStatus === 'loading' || authStatus === 'idle' ? (
                <div className="space-y-3 p-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 rounded-xl" />
                  ))}
                </div>
              ) : conversations.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-16 text-center">
                  <MessageSquare className="h-8 w-8 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                  <p className="mt-3 text-sm font-semibold">Aucune discussion</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ouvrez une annonce pour contacter un vendeur ou faire une offre.
                  </p>
                  <Button asChild size="sm" variant="outline" className="mt-4">
                    <Link href="/catalogue">Parcourir le catalogue</Link>
                  </Button>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {conversations.map((conv) => {
                    const active = conv.id === activeId
                    const isBuyer = user?.id === conv.buyer_id
                    return (
                      <li key={conv.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveId(conv.id)
                            setMobileShowThread(true)
                          }}
                          className={cn(
                            'flex w-full items-start justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/50',
                            active && 'bg-primary/5',
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-foreground">
                              {conv.listing_title || 'Conversation'}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {isBuyer ? 'Achat en cours' : 'Vente en cours'}
                              {conv.last_message_at
                                ? ` - ${formatDateFr(conv.last_message_at)}`
                                : ''}
                            </p>
                          </div>
                          {conv.unread_count > 0 && (
                            <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-[10px] font-bold text-accent-foreground tabular-nums">
                              {conv.unread_count}
                            </span>
                          )}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </aside>

          {/* Active Thread */}
          <section
            className={cn(
              'flex min-h-[540px] flex-col',
              !mobileShowThread && 'hidden lg:flex',
            )}
          >
            {!activeConv ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
                <MessageSquare className="h-9 w-9 text-muted-foreground" strokeWidth={1.5} aria-hidden="true" />
                <p className="mt-3 font-semibold">Choisissez une conversation</p>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="lg:hidden"
                      aria-label="Retour aux conversations"
                      onClick={() => setMobileShowThread(false)}
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Store className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/produit/${encodeURIComponent(listing?.slug || activeConv.listing_id)}`}
                        className="block truncate text-sm font-semibold hover:text-primary"
                      >
                        {listing?.title || activeConv.listing_title || 'Annonce'}
                      </Link>
                      {listing && (
                        <p className="text-xs text-muted-foreground tabular-nums">
                          Prix affiche: {formatMinor(listing.price_minor, listing.currency)} -{' '}
                          {listing.city}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {hasAcceptedOffer && isBuyerInActiveConv && (
                      <Button
                        type="button"
                        size="sm"
                        disabled={checkoutBusy}
                        onClick={() => handleProceedWithAcceptedOffer(1)}
                        className="bg-accent text-accent-foreground hover:bg-accent/90"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                        Passer commande
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="Bloquer cet utilisateur"
                      title="Bloquer cet utilisateur"
                      onClick={handleBlockUser}
                    >
                      <Ban className="h-4 w-4 text-muted-foreground hover:text-destructive" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                {/* Messages stream */}
                <div className="flex-1 space-y-3 overflow-y-auto p-4">
                  {hasMore && (
                    <div className="flex justify-center">
                      <Button variant="outline" size="sm" onClick={loadOlderMessages}>
                        Charger les messages precedents
                      </Button>
                    </div>
                  )}

                  {msgLoading ? (
                    <div className="space-y-3">
                      <Skeleton className="h-12 w-2/3 rounded-2xl" />
                      <Skeleton className="ml-auto h-12 w-1/2 rounded-2xl" />
                    </div>
                  ) : messages.length === 0 ? (
                    <p className="py-12 text-center text-sm text-muted-foreground">
                      Demarrez la discussion ou proposez une offre ci-dessous.
                    </p>
                  ) : (
                    messages.map((msg) => {
                      const mine = Boolean(user && msg.sender_id === user.id)
                      const isOffer = msg.kind === 'offer' && msg.offer_id
                      const knownOffer = msg.offer_id ? offersById[msg.offer_id] : undefined
                      const inferred = msg.offer_id ? inferredStates[msg.offer_id] : undefined
                      const status = knownOffer?.status ?? inferred ?? 'pending'
                      const isLatestForOffer =
                        msg.offer_id ? latestOfferMsgByOfferId[msg.offer_id]?.id === msg.id : false
                      const canRespond =
                        isOffer &&
                        isLatestForOffer &&
                        status === 'pending' &&
                        !mine &&
                        !hasAcceptedOffer

                      return (
                        <div
                          key={msg.id}
                          className={cn(
                            'flex flex-col',
                            mine ? 'items-end' : 'items-start',
                          )}
                        >
                          <div
                            className={cn(
                              'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm sm:max-w-[70%]',
                              isOffer
                                ? 'border border-primary/25 bg-primary/5 text-foreground'
                                : mine
                                  ? 'bg-primary text-primary-foreground'
                                  : 'bg-secondary text-foreground',
                            )}
                          >
                            {isOffer ? (
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-3">
                                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                                    <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
                                    Offre de prix
                                  </span>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      'text-[10px]',
                                      status === 'accepted' &&
                                        'border-emerald-500/30 bg-emerald-500/10 text-emerald-700',
                                      status === 'declined' &&
                                        'border-destructive/30 bg-destructive/10 text-destructive',
                                    )}
                                  >
                                    {status === 'accepted'
                                      ? 'Acceptée'
                                      : status === 'declined'
                                        ? 'Refusée'
                                        : status === 'superseded'
                                          ? 'Remplacée'
                                          : 'En attente'}
                                  </Badge>
                                </div>
                                <p className="font-semibold tabular-nums">{msg.body}</p>

                                {canRespond && msg.offer_id && (
                                  <div className="flex flex-wrap gap-2 pt-1">
                                    <Button
                                      type="button"
                                      size="sm"
                                      disabled={offerActionLoading === msg.offer_id}
                                      onClick={() => handleAcceptOffer(msg.offer_id!)}
                                    >
                                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                      Accepter
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="outline"
                                      disabled={offerActionLoading === msg.offer_id}
                                      onClick={() => {
                                        setCounterTargetOfferId(msg.offer_id!)
                                        setCounterAmount('')
                                        setCounterQty(knownOffer?.qty ?? 1)
                                      }}
                                    >
                                      Contre-offre
                                    </Button>
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="ghost"
                                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                      disabled={offerActionLoading === msg.offer_id}
                                      onClick={() => handleDeclineOffer(msg.offer_id!)}
                                    >
                                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                                      Refuser
                                    </Button>
                                  </div>
                                )}

                                {status === 'accepted' && isBuyerInActiveConv && isLatestForOffer && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={checkoutBusy}
                                    onClick={() =>
                                      handleProceedWithAcceptedOffer(knownOffer?.qty ?? 1)
                                    }
                                    className="bg-accent text-accent-foreground hover:bg-accent/90"
                                  >
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    Commander à ce prix
                                  </Button>
                                )}
                              </div>
                            ) : (
                              <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                            )}

                            {msg.redacted && (
                              <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300">
                                <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
                                [redacted] Coordonnee masquee pour votre protection
                              </p>
                            )}
                          </div>
                          <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-muted-foreground">
                            <span>{formatTimeFr(msg.created_at)}</span>
                            {!mine && (
                              <button
                                type="button"
                                aria-label="Signaler ce message"
                                onClick={() => setReportTargetMsg(msg)}
                                className="hover:text-destructive"
                              >
                                <Flag className="h-2.5 w-2.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })
                  )}
                  <div ref={bottomRef} />
                </div>

                {/* Offer negotiation bar */}
                {!hasAcceptedOffer && (
                  <form
                    onSubmit={handleMakeOffer}
                    className="flex flex-wrap items-end gap-2 border-t border-border bg-secondary/25 px-4 py-3"
                  >
                    <div className="min-w-[140px] flex-1 space-y-1">
                      <Label htmlFor="make-offer-amount" className="text-[11px] text-muted-foreground">
                        Proposer une offre ({currency})
                      </Label>
                      <Input
                        id="make-offer-amount"
                        inputMode="decimal"
                        value={offerAmount}
                        onChange={(e) => setOfferAmount(e.target.value)}
                        placeholder={
                          listing ? `Ex: ${listing.price_minor}` : 'Montant unitaire'
                        }
                        className="h-9 bg-card"
                      />
                    </div>
                    <div className="w-20 space-y-1">
                      <Label htmlFor="make-offer-qty" className="text-[11px] text-muted-foreground">
                        Qte
                      </Label>
                      <Input
                        id="make-offer-qty"
                        type="number"
                        min={1}
                        value={offerQty}
                        onChange={(e) => setOfferQty(Math.max(1, Number(e.target.value) || 1))}
                        className="h-9 bg-card"
                      />
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      variant="outline"
                      disabled={makingOffer || !offerAmount.trim()}
                      className="h-9"
                    >
                      {makingOffer ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Handshake className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                      )}
                      Faire une offre
                    </Button>
                  </form>
                )}

                {/* Message Composer */}
                <form
                  onSubmit={handleSendMessage}
                  className="flex items-center gap-2 border-t border-border p-3"
                >
                  <Input
                    value={composerText}
                    onChange={(e) => setComposerText(e.target.value)}
                    placeholder="Écrire un message"
                    aria-label="Message"
                    className="h-10 flex-1"
                  />
                  <Button type="submit" disabled={sendingMsg || !composerText.trim()}>
                    {sendingMsg ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Envoyer</span>
                  </Button>
                </form>
              </>
            )}
          </section>
        </div>
      </main>

      {/* Counter Offer Dialog */}
      <Dialog
        open={counterTargetOfferId !== null}
        onOpenChange={(o) => !o && setCounterTargetOfferId(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Envoyer une contre-offre</DialogTitle>
            <DialogDescription>
              Proposez un nouveau montant unitaire ({currency}) pour cette negociation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCounterSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
              <div className="space-y-1.5">
                <Label htmlFor="counter-amount">Montant ({currency})</Label>
                <Input
                  id="counter-amount"
                  inputMode="decimal"
                  required
                  value={counterAmount}
                  onChange={(e) => setCounterAmount(e.target.value)}
                  placeholder="Nouveau prix"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="counter-qty">Quantité</Label>
                <Input
                  id="counter-qty"
                  type="number"
                  min={1}
                  value={counterQty}
                  onChange={(e) => setCounterQty(Math.max(1, Number(e.target.value) || 1))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCounterTargetOfferId(null)}
              >
                Annuler
              </Button>
              <Button type="submit" disabled={Boolean(offerActionLoading)}>
                Envoyer la contre-offre
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Report Message Dialog */}
      <Dialog
        open={reportTargetMsg !== null}
        onOpenChange={(o) => !o && setReportTargetMsg(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Signaler ce message</DialogTitle>
            <DialogDescription>
              Notre équipe examinera cet échange.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReportMessage} className="space-y-4">
            <Textarea
              rows={3}
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="Précisez pourquoi ce message pose problème."
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReportTargetMsg(null)}>
                Annuler
              </Button>
              <Button type="submit" variant="destructive" disabled={reporting}>
                Signaler
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <MessagesContent />
    </Suspense>
  )
}
