'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Loader2,
  ShieldCheck,
  Store,
  Zap,
} from '@/components/icons'
import { v2Sellers } from '@/lib/v2/client'
import { useAuth } from '@/stores/auth'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Select as RadixSelect,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { COUNTRY_OPTIONS, getVerificationLabel } from '@/components/shop/v2-labels'

export default function DevenirVendeurPage() {
  const router = useRouter()
  const user = useAuth((s) => s.user)
  const seller = useAuth((s) => s.seller)
  const authStatus = useAuth((s) => s.status)
  const checkSession = useAuth((s) => s.checkSession)
  const refreshSeller = useAuth((s) => s.refreshSeller)
  const alreadySeller = useAuth((s) => s.isSeller())

  // Instant Tier-0 activation form
  const [storeName, setStoreName] = useState('')
  const [city, setCity] = useState("N'Djamena")
  const [countryCode, setCountryCode] = useState('TD')
  const [bio, setBio] = useState('')
  const [activating, setActivating] = useState(false)

  // Optional Tier 1/2 business upgrade request
  const [requestedTier, setRequestedTier] = useState<'1' | '2'>('1')
  const [businessName, setBusinessName] = useState('')
  const [taxId, setTaxId] = useState('')
  const [upgradeCity, setUpgradeCity] = useState("N'Djamena")
  const [upgradeCountry, setUpgradeCountry] = useState('TD')
  const [upgradeBio, setUpgradeBio] = useState('')
  const [upgrading, setUpgrading] = useState(false)
  const [upgradeDone, setUpgradeDone] = useState(false)

  async function handleInstantActivate() {
    if (authStatus !== 'authenticated') {
      router.push('/auth/login?next=/devenir-vendeur')
      return
    }
    setActivating(true)
    try {
      await v2Sellers.activate({
        store_name: storeName.trim() || undefined,
        city: city.trim() || undefined,
        country_code: countryCode || 'TD',
        bio: bio.trim() || undefined,
      })
      await Promise.allSettled([checkSession(true), refreshSeller()])
      toast.success('Compte vendeur active ! Vous pouvez publier votre premiere annonce.')
      router.push('/vendeur/produits/nouveau')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Activation vendeur impossible.')
    } finally {
      setActivating(false)
    }
  }

  async function handleUpgradeRequest(e: React.FormEvent) {
    e.preventDefault()
    if (authStatus !== 'authenticated') {
      router.push('/auth/login?next=/devenir-vendeur')
      return
    }
    setUpgrading(true)
    try {
      // Ensure Tier-0 seller profile exists before requesting upgrade.
      if (!alreadySeller) {
        await v2Sellers.activate({
          store_name: businessName.trim() || undefined,
          city: upgradeCity.trim() || undefined,
          country_code: upgradeCountry,
        })
      }
      await v2Sellers.upgradeRequest({
        requested_tier: requestedTier === '2' ? 2 : 1,
        business_name: businessName.trim() || undefined,
        bio: upgradeBio.trim() || undefined,
        city: upgradeCity.trim() || undefined,
        country_code: upgradeCountry,
        tax_id: taxId.trim() || undefined,
      })
      await Promise.allSettled([checkSession(true), refreshSeller()])
      setUpgradeDone(true)
      toast.success('Demande de verification envoyee avec succes.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Envoi de la demande impossible.')
    } finally {
      setUpgrading(false)
    }
  }

  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto max-w-3xl text-center">
        <p className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-accent">
          Vendre sur Dounia Market
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.025em] sm:text-4xl md:text-5xl">
          Publiez vos articles en un clic
        </h1>
        <p className="mt-3 text-base text-muted-foreground sm:text-lg">
          Tout compte acheteur peut activer le statut vendeur particulier (Tier 0) immédiatement,
          puis évoluer vers une boutique vérifiée (Tier 1 ou 2).
        </p>
      </div>

      {/* Tier-0 instant activation */}
      <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-accent">
              <Zap className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold tracking-tight">
                {alreadySeller ? 'Votre espace vendeur est actif' : 'Activation immédiate (Tier 0)'}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {alreadySeller
                  ? `Profil actuel : Tier ${seller?.profile.tier ?? 0} (${getVerificationLabel(seller?.profile.verification_status ?? 'none')}).`
                  : 'Sans attente ni papier requis : créez votre boutique personnelle et publiez votre première annonce.'}
              </p>
            </div>
          </div>
          {alreadySeller && (
            <Badge className="border border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="mr-1 h-3.5 w-3.5" aria-hidden="true" />
              Actif
            </Badge>
          )}
        </div>

        {alreadySeller ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" className="bg-accent text-accent-foreground hover:bg-accent/90">
              <Link href="/vendeur/produits/nouveau">
                Publier une annonce
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/vendeur">Ouvrir mon espace vendeur</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="tier0-store">Nom de boutique (optionnel)</Label>
                <Input
                  id="tier0-store"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder={user ? `Boutique de ${user.display_name}` : 'Ma boutique'}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tier0-city">Ville</Label>
                <Input
                  id="tier0-city"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="N'Djamena"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Pays</Label>
                <RadixSelect value={countryCode} onValueChange={setCountryCode}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_OPTIONS.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </RadixSelect>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tier0-bio">Présentation courte (optionnel)</Label>
              <Input
                id="tier0-bio"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Vente d'électronique, vêtements et articles du quotidien."
              />
            </div>
            <Button
              type="button"
              size="lg"
              onClick={handleInstantActivate}
              disabled={activating}
              className="w-full bg-accent font-semibold text-accent-foreground hover:bg-accent/90 sm:w-auto"
            >
              {activating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Activation en cours
                </>
              ) : (
                <>
                  <Store className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  {authStatus === 'authenticated'
                    ? 'Activer et publier une annonce'
                    : 'Se connecter et activer'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </div>
        )}
      </div>

      {/* Tier 1/2 upgrade request */}
      <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary text-foreground">
            <Building2 className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">
              Passer en vendeur professionnel (Tier 1 ou Tier 2)
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Optionnel : demandez la vérification de votre entreprise pour obtenir le badge vérifié
              et des plafonds étendus.
            </p>
          </div>
        </div>

        {upgradeDone ? (
          <div className="mt-6 flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="font-semibold text-foreground">Demande enregistree</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Notre equipe va examiner votre demande de verification. En attendant, vous pouvez
                deja vendre depuis votre espace vendeur.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-4">
                <Link href="/vendeur">Aller sur mon espace vendeur</Link>
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleUpgradeRequest} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Niveau demandé</Label>
                <RadixSelect
                  value={requestedTier}
                  onValueChange={(v) => setRequestedTier(v === '2' ? '2' : '1')}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">Tier 1 - Vendeur vérifié</SelectItem>
                    <SelectItem value="2">Tier 2 - Boutique entreprise</SelectItem>
                  </SelectContent>
                </RadixSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="upgrade-business">Nom commercial / Enseigne</Label>
                <Input
                  id="upgrade-business"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Ex: Maison Tchad Luxe"
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="upgrade-city">Ville</Label>
                <Input
                  id="upgrade-city"
                  value={upgradeCity}
                  onChange={(e) => setUpgradeCity(e.target.value)}
                  placeholder="N'Djamena"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Pays</Label>
                <RadixSelect value={upgradeCountry} onValueChange={setUpgradeCountry}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COUNTRY_OPTIONS.map((c) => (
                      <SelectItem key={c.code} value={c.code}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </RadixSelect>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="upgrade-tax">NIF / SIRET (optionnel)</Label>
                <Input
                  id="upgrade-tax"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="Numéro fiscal"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="upgrade-bio">Activité et catalogue</Label>
              <Textarea
                id="upgrade-bio"
                rows={3}
                value={upgradeBio}
                onChange={(e) => setUpgradeBio(e.target.value)}
                placeholder="Présentez vos produits, vos délais et votre zone de livraison."
              />
            </div>

            <div className="flex items-start gap-2.5 rounded-xl bg-secondary/60 p-3 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>
                Les données fiscales sont stockées de façon protégée et ne sont jamais affichées
                publiquement.
              </span>
            </div>

            <Button type="submit" variant="outline" disabled={upgrading}>
              {upgrading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Envoi en cours
                </>
              ) : (
                'Envoyer la demande de verification'
              )}
            </Button>
          </form>
        )}
      </div>
    </div>
  )
}
