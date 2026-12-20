# Dounia Market: Design System Contract

## 1. Visual Anchor & Product Positioning

Dounia Market is a peer-to-peer (C2C) and merchant (B2C) buy/sell marketplace connecting individuals and shops in Chad and across the region. Buyers discover items, negotiate prices directly in chat, and pay with escrow protection released via a 6-digit handoff PIN.

Spatial references and discipline:
- Editorial classifieds clarity (search-first utility, uncluttered white product cards, honest pricing in `tabular-nums`, immediate category discovery)
- High-craft resale marketplaces (trust signals rooted in transaction mechanics: escrow, 6-digit PIN handoff, seller verification tiers, zero noisy marketing banners)

## 2. Surface Polarity & Semantic Tokens

Polarity: **Warm Daylight Paper** (light default, calibrated warm charcoal dark mode).

Light mode (`:root`):
- `--background`: `oklch(0.982 0.005 85)` (warm paper canvas)
- `--card`: `oklch(1 0 0)` (crisp white surface)
- `--popover`: `oklch(1 0 0)`
- `--foreground`: `oklch(0.185 0.012 75)` (rich charcoal ink)
- `--primary`: `oklch(0.185 0.012 75)` (structural dark ink buttons and headings)
- `--primary-foreground`: `oklch(0.988 0.004 85)`
- `--secondary`: `oklch(0.952 0.007 85)` (warm stone surface)
- `--secondary-foreground`: `oklch(0.24 0.012 75)`
- `--muted`: `oklch(0.952 0.007 85)`
- `--muted-foreground`: `oklch(0.47 0.012 75)` (warm muted copy, >= 4.5:1 on paper and white)
- `--border`: `oklch(0.905 0.008 85)` (warm `1px` hairline)
- `--input`: `oklch(0.885 0.010 85)`
- `--accent`: `oklch(0.52 0.14 158)` (SINGLE vivid accent: marketplace emerald)
- `--accent-foreground`: `oklch(0.99 0 0)`
- `--ring`: `oklch(0.52 0.14 158)`
- `--destructive`: `oklch(0.55 0.19 27)`
- `--success`: `oklch(0.52 0.14 158)`

Dark mode (`.dark`):
- `--background`: `oklch(0.155 0.008 75)`
- `--card`: `oklch(0.195 0.009 75)`
- `--foreground`: `oklch(0.96 0.006 85)`
- `--primary`: `oklch(0.96 0.006 85)`
- `--primary-foreground`: `oklch(0.185 0.012 75)`
- `--secondary`: `oklch(0.24 0.009 75)`
- `--muted`: `oklch(0.24 0.009 75)`
- `--muted-foreground`: `oklch(0.69 0.010 80)`
- `--border`: `oklch(0.285 0.010 75)`
- `--accent`: `oklch(0.64 0.14 158)`
- `--accent-foreground`: `oklch(0.15 0.012 158)`

Strict bans:
- Zero ad-hoc `blue-500`, `amber-500`, `indigo-*`, or `purple-*` decorative washes or icon badges.
- Zero raw flag emojis in badges, headings, or navigation.
- Zero gradients as background filler for cards or hero copy containers.
- Zero `Inter` or `Roboto`.

## 3. Typography Hierarchy

Loaded via `next/font/google` in `app/layout.tsx` and mapped in `app/globals.css`:
- Display (`--font-display`): `Plus Jakarta Sans` (weights `600`, `700`, `800`). Tracking `-0.03em` on `h1` and `h2`, `-0.02em` on `h3` to `h6`.
- Body (`--font-sans`): `DM Sans` (weights `400`, `500`, `600`). Comfortable measure (`max-w-[65ch]`).
- Mono (`--font-mono`): `JetBrains Mono` (weights `400`, `500`, `600`). Applied with `tabular-nums` to XAF/FCFA/EUR/USD/CAD prices, 6-digit handoff PINs, and order references (`DM-2026-...`).

Scale rules:
- Hero `h1`: `clamp(2.25rem, 4.2vw, 3.5rem)`, line-height `1.04`, font-weight `800`, tracking `-0.035em`.
- Section `h2`: `1.5rem` to `2rem`, line-height `1.12`, font-weight `700`, tracking `-0.03em`.
- Card/row titles: `0.9375rem` to `1rem`, font-weight `600`.
- Metadata labels: `0.6875rem` to `0.75rem`, uppercase tracking `0.08em`, `--muted-foreground`.

## 4. Layout Grammar & Rhythm

- Container: `max-w-7xl` (`1280px`) with `px-4 sm:px-6 lg:px-8`.
- **Asymmetric 60/40 search-first hero**: Left column leads with editorial headline, concise value proposition, live search bar routing to `/catalogue?q=...`, primary emerald CTA (`Publier une annonce`), secondary link (`Explorer le catalogue`), and quick category pills wired directly to live `GET /api/v2/categories`. Right column presents a clean full-bleed photograph (`public/assets/hero-market.jpg`) paired with a `1px` hairline transaction protection strip (Sequestre, Code PIN 6 chiffres, Offres en direct).
- **Hairline-divided step strip**: Process steps separated by `1px` horizontal/vertical `--border` rules and semantic mono numerals (`01`, `02`, `03`) paired with Lucide icons. Never use three identical rounded shadow cards for marketing features.
- **Category discovery**: 4 editorial photographic tiles matching live Go v2 slugs (`phones`, `fashion`, `home`, `vehicles`) with clean photography above and `1px`-hairline white caption bars below (zero gradient scrims), above a clean horizontal wrap of all 10 live categories (`electronics`, `phones`, `fashion`, `home`, `vehicles`, `beauty`, `baby-kids`, `sports`, `food-grocery`, `services`) using consistent Lucide icons.
- **Border & shadow regime**: Structural `1px solid var(--border)` hairlines define hierarchy. Reserve soft elevation solely for popovers, drawers, and subtle hover lift on listing cards. Never nest bordered cards inside bordered cards without strong functional reason.
- **Mobile navigation (`< md`)**: Sticky bottom tab bar (`Accueil`, `Catalogue`, `Vendre`, `Messages`, `Compte`) with safe-area bottom inset and `pb-20 md:pb-0` on `<main>` so content and footer never get occluded on `390x844`.

## 5. Iconography, Controls & Copy Hygiene

- Icon family: `lucide-react` exclusively (`strokeWidth={1.75}` default, `2` for emphasis), aligned in square optical containers (`w-5 h-5` or `w-4 h-4`, `>= 36px` touch targets on icon buttons).
- Zero raw native HTML `<select>`, `type="date|time|month"`, or unstyled checkboxes/radios. Use Radix UI primitives matching the warm paper token set.
- Zero em-dashes (U+2014) or en-dashes (U+2013) anywhere in UI copy, metadata, or docs. Use hyphens, colons, or commas.
- Zero empty placeholder boxes; photography resides under `public/assets/` and renders with explicit aspect ratios (`object-cover`) so `CLS < 0.1`.
- Product UI copy: natural, accented French aligned with the peer-to-peer and merchant marketplace (`Achetez, negociez et vendez en toute confiance`, zero legacy diaspora freight/customs framing).

## 6. Photography Assets (`public/assets/`)

- `hero-market.jpg`: sunlit boutique marketplace interior with greenery and warm wood display
- `cat-phones.jpg`: matte smartphone close-up (`phones`)
- `cat-fashion.jpg`: warm minimalist boutique garments and leather accessories (`fashion`)
- `cat-home.jpg`: bright natural-light living room with rattan and warm timber (`home`)
- `cat-vehicles.jpg`: clean modern SUV in bright sunlit environment (`vehicles`)

## 7. Memorable Craft Element

The **transaction protection strip** anchored cleanly below the hero photograph and echoed on checkout: crisp `JetBrains Mono` step/PIN telemetry paired with `1px` warm paper hairlines and disciplined emerald status accents, making buyer protection and direct price negotiation unmistakable above the fold.
