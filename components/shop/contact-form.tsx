'use client'

import { useState } from 'react'
import { CheckCircle2, Loader2 } from '@/components/icons'
import { NETWORK_ERROR } from '@/lib/v2/error-messages'
import { V2ApiError, v2Support } from '@/lib/v2/client'
import { useAuth } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function ContactForm() {
  const user = useAuth((s) => s.user)
  const [name, setName] = useState<string | null>(null)
  const [contact, setContact] = useState<string | null>(null)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [sentTo, setSentTo] = useState('')

  // The account fills the first two fields until the visitor types something else.
  const shownName = name ?? user?.display_name ?? ''
  const shownContact = contact ?? user?.email ?? user?.phone ?? ''

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError('')
    try {
      await v2Support.send({ name: shownName, contact: shownContact, subject, body })
      setSentTo(shownContact.trim())
    } catch (err) {
      setError(err instanceof V2ApiError ? err.message : NETWORK_ERROR)
    } finally {
      setSending(false)
    }
  }

  if (sentTo) {
    return (
      <div role="status" className="rounded-2xl bg-secondary/60 p-6">
        <CheckCircle2 className="h-6 w-6 text-accent" aria-hidden="true" />
        <p className="mt-3 text-lg font-semibold">Message envoyé</p>
        <p className="mt-1 text-sm text-muted-foreground">Nous vous répondrons à {sentTo}.</p>
        <Button
          type="button"
          variant="outline"
          className="mt-5"
          onClick={() => {
            setSentTo('')
            setSubject('')
            setBody('')
          }}
        >
          Écrire un autre message
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">Nom</Label>
          <Input
            id="contact-name"
            value={shownName}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoComplete="name"
            required
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-reply">E-mail ou téléphone</Label>
          <Input
            id="contact-reply"
            value={shownContact}
            onChange={(e) => setContact(e.target.value)}
            minLength={5}
            maxLength={200}
            autoComplete="email"
            required
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="contact-subject">Sujet</Label>
        <Input
          id="contact-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={150}
          required
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="contact-body">Message</Label>
        <Textarea
          id="contact-body"
          className="min-h-40"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={5000}
          placeholder="Pour une commande, donnez sa référence. Ne donnez jamais votre code PIN."
          required
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={sending} className="w-full gap-2 sm:w-auto">
        {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        Envoyer
      </Button>
    </form>
  )
}
