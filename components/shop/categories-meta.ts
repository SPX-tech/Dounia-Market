import type { PictarelIcon, PictarelIconProps } from '@pictarel/react'
import {
  AppleFruitIcon,
  BackpackIcon,
  CarIcon,
  CpuIcon,
  DumbbellIcon,
  PhoneIcon,
  ShirtIcon,
  SofaIcon,
  SparkleEmptyIcon,
  WrenchIcon,
} from '@pictarel/react'

export interface CategoryMeta {
  slug: string
  label: string
  shortLabel: string
  subtitle: string
  icon: PictarelIcon<PictarelIconProps>
}

export const CHAD_CITIES: Array<{ value: string; label: string }> = [
  { value: 'all', label: 'Tout le Tchad' },
  { value: "N'Djamena", label: "N'Djamena" },
  { value: 'Moundou', label: 'Moundou' },
  { value: 'Sarh', label: 'Sarh' },
  { value: 'Abéché', label: 'Abéché' },
  { value: 'Kélo', label: 'Kélo' },
  { value: 'Doba', label: 'Doba' },
]

export const DEFAULT_CATEGORIES: CategoryMeta[] = [
  {
    slug: 'phones',
    label: 'Téléphones & Tablettes',
    shortLabel: 'Téléphones',
    subtitle: 'Smartphones',
    icon: PhoneIcon,
  },
  {
    slug: 'electronics',
    label: 'Électronique',
    shortLabel: 'Électronique',
    subtitle: 'PC, TV, audio',
    icon: CpuIcon,
  },
  {
    slug: 'fashion',
    label: 'Mode & Vêtements',
    shortLabel: 'Mode',
    subtitle: 'Vêtements',
    icon: ShirtIcon,
  },
  {
    slug: 'home',
    label: 'Maison & Jardin',
    shortLabel: 'Maison',
    subtitle: 'Meubles, déco',
    icon: SofaIcon,
  },
  {
    slug: 'vehicles',
    label: 'Véhicules',
    shortLabel: 'Véhicules',
    subtitle: 'Autos, motos',
    icon: CarIcon,
  },
  {
    slug: 'beauty',
    label: 'Beauté & Santé',
    shortLabel: 'Beauté',
    subtitle: 'Soins, parfums',
    icon: SparkleEmptyIcon,
  },
  {
    slug: 'baby-kids',
    label: 'Bébé & Enfants',
    shortLabel: 'Enfants',
    subtitle: 'Puériculture',
    icon: BackpackIcon,
  },
  {
    slug: 'sports',
    label: 'Sports & Loisirs',
    shortLabel: 'Sports',
    subtitle: 'Équipement',
    icon: DumbbellIcon,
  },
  {
    slug: 'food-grocery',
    label: 'Alimentation & Épicerie',
    shortLabel: 'Alimentation',
    subtitle: 'Épicerie locale',
    icon: AppleFruitIcon,
  },
  {
    slug: 'services',
    label: 'Services',
    shortLabel: 'Services',
    subtitle: 'Artisans',
    icon: WrenchIcon,
  },
]

export const CATEGORY_META_BY_SLUG: Record<string, CategoryMeta> = Object.fromEntries(
  DEFAULT_CATEGORIES.map((c) => [c.slug, c]),
)

export const HEADER_CATEGORY_SLUGS = [
  'phones',
  'electronics',
  'fashion',
  'home',
  'vehicles',
  'beauty',
  'food-grocery',
  'services',
] as const

/** The name shown for a category. The names stored for the first categories have no accents. */
export const categoryLabel = (category: { slug: string; name: string }) =>
  CATEGORY_META_BY_SLUG[category.slug]?.label ?? category.name
