import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactForm } from '@/components/shop/contact-form'

export const metadata: Metadata = {
  title: 'Contact - Dounia Market',
  description: "Une question sur une commande, une annonce ou votre compte ? Écrivez à l'équipe.",
}

export default function ContactPage() {
  return (
    <div className="container-page py-10 md:py-14">
      <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-[1fr_1.4fr] md:gap-16">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Contact</h1>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Une question sur une commande, une annonce ou votre compte ? Écrivez-nous ici ou à{' '}
            <a
              href="mailto:support@douniamarket.com"
              className="font-medium text-foreground underline underline-offset-4"
            >
              support@douniamarket.com
            </a>
            .
          </p>
          <p className="mt-6 border-t border-border pt-6 text-sm leading-relaxed text-muted-foreground">
            Un article abîmé ou jamais reçu ? Ouvrez un litige depuis{' '}
            <Link
              href="/compte/commandes"
              className="font-medium text-foreground underline underline-offset-4"
            >
              votre commande
            </Link>{' '}
            : l&apos;argent reste bloqué pendant que nous regardons.
          </p>
        </div>
        <ContactForm />
      </div>
    </div>
  )
}
