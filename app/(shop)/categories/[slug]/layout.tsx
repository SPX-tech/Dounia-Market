import type { Metadata } from 'next'
import { categoryLabel } from '@/components/shop/categories-meta'
import { buildUpstreamV2Url } from '@/lib/v2/server'
import type { ListCategoriesOutputBody } from '@/lib/v2/types'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  try {
    const res = await fetch(buildUpstreamV2Url('categories'), { next: { revalidate: 300 } })
    const { items } = (await res.json()) as ListCategoriesOutputBody
    const category = items?.find((c) => c.slug === decodeURIComponent(slug))
    if (!category) return { title: 'Catégorie introuvable', robots: { index: false } }
    const name = categoryLabel(category)
    return { title: name, description: `${name} : les annonces du moment au Tchad, neuf et occasion.` }
  } catch (err) {
    // The page still works and shows its own error: only its title stays general.
    console.error('category title', err)
    return { title: 'Catégorie' }
  }
}

export default function CategoryLayout({ children }: { children: React.ReactNode }) {
  return children
}
