'use client'

import { Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, Loader2, Mail, Phone, ShieldCheck } from '@/components/icons'
import { toast } from 'sonner'
import { useAuth } from '@/stores/auth'
import { safeInternalPath } from '@/components/shop/v2-labels'
import { useCodeChannels } from '@/lib/v2/use-code-channels'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

function defaultRouteForRoles(roles?: string[]) {
  if (!roles) return '/compte'
  if (roles.includes('admin') || roles.includes('super_admin')) return '/admin'
  if (roles.includes('seller')) return '/vendeur'
  return '/compte'
}

function LoginInner() {
  const searchParams = useSearchParams()
  const nextRaw = searchParams.get('next') || searchParams.get('redirect')

  const sendOtp = useAuth((s) => s.sendOtp)
  const verifyOtp = useAuth((s) => s.verifyOtp)
  const login = useAuth((s) => s.login)

  function go(roles?: string[]) {
    const dest = nextRaw
      ? safeInternalPath(nextRaw, defaultRouteForRoles(roles))
      : defaultRouteForRoles(roles)
    window.location.assign(dest)
  }

  // Password tab state
  const [pwChannel, setPwChannel] = useState<'email' | 'phone'>('email')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [pwLoading, setPwLoading] = useState(false)
  const [pwError, setPwError] = useState<string | null>(null)

  // OTP tab state
  const channels = useCodeChannels()
  const [otpChannel, setOtpChannel] = useState<'email' | 'phone'>('email')
  const codeChannel = channels.includes(otpChannel) ? otpChannel : (channels[0] ?? 'email')
  const [otpStep, setOtpStep] = useState<'destination' | 'code'>('destination')
  const [destination, setDestination] = useState('')
  const [challengeId, setChallengeId] = useState('')
  const [code, setCode] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [otpLoading, setOtpLoading] = useState(false)
  const [otpError, setOtpError] = useState<string | null>(null)

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault()
    const clean = identifier.trim()
    if (!clean || !password) return
    setPwLoading(true)
    setPwError(null)
    const res = await login({
      email: pwChannel === 'email' ? clean : undefined,
      phone: pwChannel === 'phone' ? clean : undefined,
      password,
      device_label: 'Web',
    })
    setPwLoading(false)
    if (res.success) {
      toast.success('Connexion réussie')
      go(res.roles)
    } else {
      setPwError(res.error || 'Identifiants invalides.')
    }
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault()
    const clean = destination.trim()
    if (!clean) return
    setOtpLoading(true)
    setOtpError(null)
    const res = await sendOtp({
      channel: codeChannel,
      destination: clean,
      purpose: 'login',
    })
    setOtpLoading(false)
    if (res.success && res.data) {
      setChallengeId(res.data.challenge_id)
      setOtpStep('code')
      toast.success('Code envoyé', {
        description: `Vérifiez ${res.data.destination_masked || clean}.`,
      })
    } else {
      setOtpError(res.error || "Impossible d'envoyer le code.")
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault()
    if (!code.trim()) return
    setOtpLoading(true)
    setOtpError(null)
    const res = await verifyOtp({
      channel: codeChannel,
      destination: destination.trim(),
      purpose: 'login',
      challenge_id: challengeId,
      code: code.trim(),
      display_name: displayName.trim() || undefined,
      device_label: 'Web',
    })
    setOtpLoading(false)
    if (res.success) {
      toast.success('Connexion réussie')
      go(res.roles)
    } else {
      setOtpError(res.error || 'Code invalide.')
    }
  }

  return (
    <div className="container-page flex min-h-[70vh] items-center justify-center py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-card text-foreground">
            <ShieldCheck size={22} accent="var(--accent)" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold tracking-[-0.02em]">Connexion</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Accédez à votre compte Dounia Market.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6">
          <Tabs defaultValue="password">
            {channels.length > 0 && (
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="password">Mot de passe</TabsTrigger>
                <TabsTrigger value="otp">Code par e-mail</TabsTrigger>
              </TabsList>
            )}

            <TabsContent value="password" className={channels.length > 0 ? 'mt-6' : 'mt-0'}>
              <form onSubmit={handlePasswordLogin} className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={pwChannel === 'email' ? 'default' : 'outline'}
                    onClick={() => {
                      setPwChannel('email')
                      setIdentifier('')
                    }}
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    E-mail
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={pwChannel === 'phone' ? 'default' : 'outline'}
                    onClick={() => {
                      setPwChannel('phone')
                      setIdentifier('')
                    }}
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    Téléphone
                  </Button>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="login-identifier">
                    {pwChannel === 'email' ? 'Adresse e-mail' : 'Numéro de téléphone'}
                  </Label>
                  <Input
                    id="login-identifier"
                    type={pwChannel === 'email' ? 'email' : 'tel'}
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      pwChannel === 'email' ? 'vous@exemple.com' : '+235 66 00 00 00'
                    }
                    autoComplete={pwChannel === 'email' ? 'email' : 'tel'}
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor="login-password">Mot de passe</Label>
                    <Link
                      href="/auth/mot-de-passe-oublie"
                      className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
                    >
                      Mot de passe oublié ?
                    </Link>
                  </div>
                  <Input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                </div>

                {pwError && <p className="text-sm font-medium text-destructive">{pwError}</p>}

                <Button type="submit" className="w-full bg-accent font-semibold text-accent-foreground hover:bg-accent/90" disabled={pwLoading}>
                  {pwLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Connexion
                    </>
                  ) : (
                    <>
                      <span>Se connecter</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="otp" className="mt-6">
              {otpStep === 'destination' ? (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  {channels.length > 1 && (
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={codeChannel === 'email' ? 'default' : 'outline'}
                        onClick={() => {
                          setOtpChannel('email')
                          setDestination('')
                        }}
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        E-mail
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={codeChannel === 'phone' ? 'default' : 'outline'}
                        onClick={() => {
                          setOtpChannel('phone')
                          setDestination('')
                        }}
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        SMS
                      </Button>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="otp-destination">
                      {codeChannel === 'email' ? 'Adresse e-mail' : 'Numéro de téléphone'}
                    </Label>
                    <Input
                      id="otp-destination"
                      type={codeChannel === 'email' ? 'email' : 'tel'}
                      required
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder={
                        codeChannel === 'email' ? 'vous@exemple.com' : '+235 66 00 00 00'
                      }
                      autoComplete={codeChannel === 'email' ? 'email' : 'tel'}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="otp-name">Nom affiché (si nouveau compte)</Label>
                    <Input
                      id="otp-name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ex: Moussa Mahamat"
                    />
                  </div>

                  {otpError && <p className="text-sm font-medium text-destructive">{otpError}</p>}

                  <Button type="submit" className="w-full" disabled={otpLoading}>
                    {otpLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Envoi
                      </>
                    ) : (
                      'Recevoir un code'
                    )}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpStep('destination')
                      setOtpError(null)
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    Modifier la destination
                  </button>
                  <div className="space-y-1.5">
                    <Label htmlFor="otp-code">Code à 6 chiffres</Label>
                    <Input
                      id="otp-code"
                      inputMode="numeric"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="123456"
                      autoComplete="one-time-code"
                      className="font-mono tracking-widest"
                    />
                    <p className="text-xs text-muted-foreground">Envoyé à {destination}.</p>
                  </div>
                  {otpError && <p className="text-sm font-medium text-destructive">{otpError}</p>}
                  <Button type="submit" className="w-full bg-accent font-semibold text-accent-foreground hover:bg-accent/90" disabled={otpLoading}>
                    {otpLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Vérification
                      </>
                    ) : (
                      'Valider et se connecter'
                    )}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Pas encore de compte ?{' '}
          <Link
            href={
              nextRaw
                ? `/auth/register?next=${encodeURIComponent(safeInternalPath(nextRaw))}`
                : '/auth/register'
            }
            className="font-semibold text-accent hover:underline"
          >
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginInner />
    </Suspense>
  )
}
