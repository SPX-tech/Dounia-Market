# Dounia Market: Design System Contract

## 1. Visual Anchor & Product Positioning

Dounia Market is a peer-to-peer (C2C) and merchant (B2C) buy/sell marketplace serving Chad (N'Djamena, Moundou, Sarh, Abéché, Kélo, Doba). Buyers search directly from the header, browse by category, negotiate in chat, and confirm delivery with a 6-digit handoff PIN.

Spatial grammar:
- Search-first utilitarian marketplace (Leboncoin / Jiji / Back Market clarity)
- Above-the-fold listings directory and 10-category icon grid, zero SaaS marketing hero
- Zero AI-generated images and zero stock lifestyle banners; real seller photography stands out inside listing cards

## 2. Surface Polarity & Semantic Tokens

Polarity: **Crisp Editorial Commerce** (neutral daylight paper canvas, pure white cards, sharp `1px` hairlines, restrained deep forest emerald accent).

Light mode (`:root`):
- `--background`: `oklch(0.985 0.002 90)` (`#FAFAFA`)
- `--card`: `oklch(1 0 0)` (`#FFFFFF`)
- `--popover`: `oklch(1 0 0)`
- `--foreground`: `oklch(0.16 0.005 260)` (`#141414`)
- `--primary`: `oklch(0.16 0.005 260)`
- `--primary-foreground`: `oklch(0.99 0 0)`
- `--secondary`: `oklch(0.955 0.003 90)`
- `--muted`: `oklch(0.955 0.003 90)`
- `--muted-foreground`: `oklch(0.45 0.006 260)`
- `--border`: `oklch(0.905 0.004 90)`
- `--input`: `oklch(0.87 0.005 90)`
- `--accent`: `oklch(0.47 0.105 162)` (deep forest emerald `#116B4F`)
- `--accent-foreground`: `oklch(0.99 0 0)`
- `--ring`: `oklch(0.47 0.105 162)`
- `--radius`: `0.5rem`

Dark mode (`.dark`):
- `--background`: `oklch(0.145 0.005 260)`
- `--card`: `oklch(0.185 0.006 260)`
- `--foreground`: `oklch(0.96 0.003 90)`
- `--border`: `oklch(0.275 0.006 260)`
- `--accent`: `oklch(0.64 0.125 162)`
- `--accent-foreground`: `oklch(0.13 0.015 162)`

Strict bans:
- Zero gradients as card or hero background filler.
- Zero AI-generated images or unrelated stock photography.
- Zero em-dashes (U+2014) or en-dashes (U+2013) anywhere in UI copy, metadata, or docs.
- Zero raw native HTML `<select>`, `type="date|time|month"`, or unstyled checkboxes.

## 3. Typography Hierarchy

Loaded via `next/font/google` in `app/layout.tsx` and mapped in `app/globals.css`:
- UI & Display (`--font-sans` / `--font-display`): `IBM Plex Sans` (`400`, `500`, `600`, `700`). Tracking `-0.02em` on `h1` to `h3`, `-0.015em` on `h4` to `h6`.
- Mono (`--font-mono`): `IBM Plex Mono` (`400`, `500`, `600`), strictly `tabular-nums` for prices (FCFA/XAF/EUR/USD/CAD), 6-digit handoff PINs, and order references.

## 4. Iconography & Brand Mark

- Icon library: **`@pictarel/react`** (`0.1.0`, Registre collection, `24x24` grid, `1.75` stroke, two-tone `accent` layer via `accent="var(--accent)"`). Zero `lucide-react`.
- Shared adapter: `components/icons/index.tsx` (RSC-safe, strips legacy `strokeWidth` props so Pictarel geometry stays canonical).
- Brand mark: Inline `<BrandMark />` (`components/shop/brand-mark.tsx`) rendering the curved-arc emblem (`data-brand-logo="true"`) in `var(--accent)` paired with live `IBM Plex Sans` wordmark text.

## 5. Layout Grammar

- **Integrated search-first header (`site-header.tsx`)**: Brand mark + keyword & Chad city selector (`RadixSelect`) + `Déposer une annonce` CTA + compact icon nav (`Messages`, `Favoris`, `Notifications`, `Panier`, `Compte`). Mobile gets an inline search row directly below the header bar.
- **Category utility rail**: Single horizontal bar below the header (`Catalogue` + key categories with `@pictarel/react` icons + `Comment ça marche`, `Suivi`, currency selector).
- **Homepage (`app/(shop)/page.tsx`)**:
  1. Compact intro strip (`h1` + 1-line Chad marketplace summary + quick CTAs)
  2. All 10 live Go v2 categories rendered as a clean 2x5 / 5x2 icon tile grid (`@pictarel/react` two-tone icons)
  3. Above-the-fold `Annonces récentes` grid (`FeaturedProducts`) with quick seller-type filters and a crisp launch empty state
  4. Compact 3-column protection mechanics row (`Séquestre intégré`, `Validation par code PIN`, `Offres directes`)
- **Mobile navigation (`< md`)**: Sticky bottom tab bar (`Accueil`, `Catalogue`, `Vendre`, `Messages`, `Compte`) using `@pictarel/react` icons with `accent="var(--accent)"` and `bold` on active/primary items.
