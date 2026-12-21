# Dounia Market: Design System Contract

## 1. Visual Anchor & Product Positioning

Dounia Market is a peer-to-peer (C2C) and merchant (B2C) buy/sell marketplace serving Chad (N'Djamena, Moundou, Sarh, Abéché, Kélo, Doba).

Spatial grammar: **Airy Consumer Marketplace** (Vinted / Wallapop clarity):
- Pure `#FFFFFF` canvas with soft borderless tonal surfaces (`#F3F4F2` / `#F6F7F5`) instead of stacked `1px` gray wireframe boxes
- Single-row sticky header with pill-rounded soft-fill search bar (keyword + Chad city `RadixSelect`)
- Airy borderless `@pictarel/react` squircle category strip directly on white
- One compact high-contrast deep-forest editorial anchor (`#0F2921`) with zero AI-generated imagery
- Borderless photo-first `aspect-[4/5]` product cards (`rounded-2xl` imagery, floating frosted heart and quick-add controls, bold `IBM Plex Mono` FCFA price cleanly underneath on white)

## 2. Surface Polarity & Semantic Tokens

Light mode (`:root`):
- `--background`: `#FFFFFF` (`oklch(1 0 0)`)
- `--foreground`: `#111315` (`oklch(0.155 0.006 250)`)
- `--secondary` / `--muted`: `#F3F4F2` (`oklch(0.962 0.004 120)`)
- `--surface-soft`: `#F6F7F5`
- `--brand-dark`: `#0F2921`
- `--accent`: `#0E7A56` (`oklch(0.50 0.115 162)`)
- `--border`: `oklch(0.928 0.004 120)` (light hairline used sparingly for major structural dividers only)

Strict bans:
- Zero AI-generated images. Real product photography only inside listing cards and galleries.
- Zero stacked wireframe boxes around pills, icons, cards, and chips.
- Zero em-dashes (U+2014) or en-dashes (U+2013) anywhere in copy, docs, or code.
- Zero raw native HTML `<select>`, `type="date|time|month"`, or unstyled checkboxes.

## 3. Typography & Iconography

- UI & Display: `IBM Plex Sans` (`400`, `500`, `600`, `700`) via `next/font/google`.
- Numeric / Prices / PINs: `IBM Plex Mono` (`400`, `500`, `600`) with `tabular-nums`.
- Icon library: **`@pictarel/react`** (`0.1.0`, Registre collection, two-tone `accent="var(--accent)"`) via RSC-safe `components/icons/index.tsx`. Zero `lucide-react`.
- Brand mark: Inline `<BrandMark />` (`components/shop/brand-mark.tsx`) preserving the original `#C9872B` gold mark (`strokeWidth="7"`) and `#111A31` wordmark ink paired with live `IBM Plex Sans`.
