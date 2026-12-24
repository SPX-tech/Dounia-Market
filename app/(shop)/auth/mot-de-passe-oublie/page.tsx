'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Loader2, Mail, Phone } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { V2ApiError, v2Auth } from '@/lib/v2/client'
import { useKnownCodeChannels } from '@/lib/v2/use-code-channels'
import type { OtpChannel } from '@/lib/v2/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ForgottenPasswordPage() {
  const channels = useKnownCodeChannels()
  const sendOtp = useAuth((s) => s.sendOtp)
  const verifyOtp = useAuth((s) => s.verifyOtp)

  const [wanted, setWanted] = useState<OtpChannel>('email')
  const [destination, setDestination] = useState('')
  const [challengeId, setChallengeId] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [codeAccepted, setCodeAccepted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const channel = channels?.includes(wanted) ? wanted : (channels?.[0] ?? 'email')
  const byEmail = channel === 'email'

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const res = await sendOtp({ channel, destination: destination.trim(), purpose: 'login' })
    setLoading(false)
    if (res.success && res.data) {
      setChallengeId(res.data.challenge_id)
      setCode('')
    } else {
      setError(res.error || "Le code n'a pas pu être envoyé.")
    }
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    // The code works once: if only the password is refused, the next try must not send it again.
    if (!codeAccepted) {
      const res = await verifyOtp({
        channel,
        destination: destination.trim(),
        purpose: 'login',
        challenge_id: challengeId,
        code: code.trim(),
        device_label: 'Web',
      })
      if (!res.success) {
        setLoading(false)
        setError(res.error || 'Code incorrect ou expiré.')
        return
      }
      setCodeAccepted(true)
    }
    try {
      await v2Auth.changePassword({ new_password: password })
      toast.success('Mot de passe modifié')
      window.location.assign('/compte')
    } catch (err) {
      setLoading(false)
      setError(
        err instanceof V2ApiError && err.status === 403
          ? 'Ce code a été utilisé il y a trop longtemps. Demandez un nouveau code.'
          : "Le mot de passe n'a pas pu être modifié. Réessayez.",
      )
    }
  }

  function restart() {
    setChallengeId('')
    setCodeAccepted(false)
    setError(null)
  }

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Mot de passe oublié</h1>

        {channels === null ? (
          <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Chargement
          </p>
        ) : channels.length === 0 ? (
          <div className="mt-3 space-y-4 text-sm text-muted-foreground">
            <p>
              L&apos;envoi de codes n&apos;est pas encore disponible. Écrivez au support depuis l&apos;adresse
              de votre compte : nous vous aiderons à le retrouver.
            </p>
            <Button asChild variant="outline">
              <a href="mailto:support@douniamarket.com?subject=Mot%20de%20passe%20oubli%C3%A9">
                <Mail className="h-4 w-4" aria-hidden="true" />
                support@douniamarket.com
              </a>
            </Button>
          </div>
        ) : !challengeId ? (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              Nous vous envoyons un code pour choisir un nouveau mot de passe.
            </p>
            <form onSubmit={handleSend} className="mt-6 space-y-4">
              {channels.length > 1 && (
                <div className="grid grid-cols-2 gap-2">
                  {channels.map((c) => (
                    <Button
                      key={c}
                      type="button"
                      size="sm"
                      variant={channel === c ? 'default' : 'outline'}
                      aria-pressed={channel === c}
                      onClick={() => {
                        setWanted(c)
                        setDestination('')
                        setError(null)
                      }}
                    >
                      {c === 'email' ? (
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {c === 'email' ? 'E-mail' : 'Téléphone'}
                    </Button>
                  ))}
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="reset-destination">
                  {byEmail ? 'Adresse e-mail' : 'Numéro de téléphone'}
                </Label>
                <Input
                  id="reset-destination"
                  type={byEmail ? 'email' : 'tel'}
                  required
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder={byEmail ? 'vous@exemple.com' : '+235 66 00 00 00'}
                  autoComplete={byEmail ? 'email' : 'tel'}
                />
              </div>
              <FormError message={error} />
              <Button type="submit" className="w-full" disabled={loading || !destination.trim()}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Recevoir un code
              </Button>
            </form>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted-foreground">
              Code envoyé à <span className="font-medium text-foreground">{destination.trim()}</span>.
              {byEmail && ' Regardez aussi dans les courriers indésirables.'}
            </p>
            <form onSubmit={handleReset} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="reset-code">Code à 6 chiffres</Label>
                <Input
                  id="reset-code"
                  inputMode="numeric"
                  required
                  pattern="[0-9]{6}"
                  maxLength={6}
                  title="6 chiffres"
                  disabled={codeAccepted}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  autoComplete="one-time-code"
                  className="font-mono tracking-widest"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reset-password">Nouveau mot de passe</Label>
                <Input
                  id="reset-password"
                  type="password"
                  required
                  minLength={8}
                  maxLength={128}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="8 caractères minimum"
                  autoComplete="new-password"
                />
              </div>
              <FormError message={error} />
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                Changer le mot de passe
              </Button>
              <Button type="button" variant="link" className="w-full" onClick={restart} disabled={loading}>
                Demander un autre code
              </Button>
            </form>
          </>
        )}

        <Link
          href="/auth/login"
          className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Retour à la connexion
        </Link>
      </div>
    </div>
  )
}

function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="text-sm font-medium text-destructive">
      {message}
    </p>
  )
}
