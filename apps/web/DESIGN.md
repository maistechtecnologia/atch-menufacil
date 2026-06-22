---
name: MenuFacil
description: Multi-tenant restaurant SaaS — warm for diners, efficient for operators.
colors:
  primary: "#FF6B35"
  primary-dark: "#E55A2B"
  primary-light: "#FF8A5C"
  primary-50: "#FFF3ED"
  primary-100: "#FFE4D4"
  primary-700: "#BF4520"
  secondary-ink: "#2D3436"
  accent-gold: "#FDCB6E"
  success: "#00B894"
  danger: "#E17055"
  background: "#FAFAFA"
  card: "#FFFFFF"
  foreground: "#0A0E1A"
  muted: "#F1F3F5"
  muted-foreground: "#6B7280"
  border: "#E5E8EB"
typography:
  display:
    fontFamily: "Inter, system-ui, -apple-system, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "normal"
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "normal"
rounded:
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  card: "1.5rem"
  full: "9999px"
spacing:
  xs: "0.5rem"
  sm: "0.75rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.card}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
    height: "2.5rem"
  button-primary-hover:
    backgroundColor: "{colors.primary-dark}"
    textColor: "{colors.card}"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-ghost:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.md}"
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.card}"
    padding: "1.5rem"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.md}"
    padding: "0.75rem 1rem"
    height: "2.75rem"
  badge:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.full}"
    padding: "0.125rem 0.625rem"
---

# Design System: MenuFacil

## 1. Overview

**Creative North Star: "The Warm Service Counter"**

MenuFacil is hospitality made digital. The same system serves two people at once: the diner on the other side of the counter, who should feel invited and cared for, and the operator behind it, who needs to move fast and never second-guess a control during a rush. The signature orange (`#FF6B35`) carries the appetite and warmth; structure, restraint, and earned familiarity carry the trust. The tool disappears into the task — quietly dense and calm in the admin, appetizing and reassuring on the storefront.

This is multi-tenant by construction. Customer-facing surfaces theme through tenant CSS variables (`--tenant-primary`), so each restaurant brings its own color to the storefront while the admin keeps a consistent MenuFacil identity. Warmth lives in the accent, the typography, and the imagery — never smeared across the whole surface as a tinted near-white "cream" body. Backgrounds stay clean and neutral so the food and the data both read.

The system explicitly rejects the cluttered legacy POS look (dated, gray, dense enterprise restaurant software), the generic AI/SaaS template (identical card grids, gradient-text heroes, tiny uppercase eyebrows), over-designed playfulness that undermines operator trust mid-service, and the cold corporate sterility that strips out all hospitality.

**Key Characteristics:**
- Warm orange accent on a clean neutral canvas — never a cream/sand body.
- One typeface (Inter) doing all the work; weight and size carry hierarchy.
- Confident, tactile components with real press feedback and full state coverage.
- Flat at rest; soft shadow only as a response to state.
- Dual posture: appetizing for diners, dense and fast for operators.

## 2. Colors

A warm, food-forward accent disciplined by a clean, near-neutral system so density and appetite both read.

### Primary
- **Service Orange** (`#FF6B35`): The brand's voice. Primary actions, current selection, active nav, key state indicators, and the storefront's default tenant color. Hover deepens to **Counter Orange** (`#E55A2B`). The 50/100 tints (`#FFF3ED`, `#FFE4D4`) carry soft backgrounds and selected rows; never let the full-saturation accent bleed onto inactive states.

### Secondary
- **Slate Ink** (`#2D3436`): The grounded secondary — strong text, dark surfaces, and contrast against the orange. Reads as dependable, not corporate.

### Tertiary
- **Appetite Gold** (`#FDCB6E`): Sparingly, for highlights, ratings, and loyalty/reward moments. A warm companion to the orange, never a second primary.

### Neutral
- **Canvas** (`#FAFAFA`): The default app background. A true off-white at near-zero chroma — deliberately NOT a warm cream.
- **Surface White** (`#FFFFFF`): Cards, panels, sheets, the second layer above the canvas.
- **Ink** (`#0A0E1A`): Headings and primary text.
- **Muted Ink** (`#6B7280`): Secondary text and labels — kept dark enough to clear 4.5:1, not "elegant" light gray.
- **Hairline** (`#E5E8EB`): Borders, dividers, input strokes.

### Semantic
- **Fresh Green** (`#00B894`) success · **Ember** (`#E17055`) danger/destructive · gold-amber warning. State colors use a tinted-background + saturated-text pairing (e.g. `bg-emerald-500/15 text-emerald-700`) for legible badges.

### Named Rules
**The Clean Counter Rule.** The body background is a true neutral off-white (`#FAFAFA`), never a warm cream/sand/parchment. Warmth is carried by the orange accent, the food imagery, and the type — never by tinting the canvas.

**The Tenant Variable Rule.** On any customer-facing surface, brand color comes from `var(--tenant-primary)` / `var(--tenant-primary-dark)`. Hardcoding `#FF6B35` into a storefront component is forbidden — it breaks multi-tenant theming.

## 3. Typography

**Display Font:** Inter (with `system-ui, -apple-system, sans-serif` fallback)
**Body Font:** Inter (same family)
**Label Font:** Inter (same family)

**Character:** One well-tuned grotesque sans does everything — headings, buttons, labels, body, and dense data. There is no display/body pairing; with this many UI elements, exaggerated type contrast would only create noise. Hierarchy comes from weight and size on a tight, fixed rem scale (not fluid clamps).

### Hierarchy
- **Display** (700, 1.875rem/30px, line-height 1.1, -0.02em): Page titles and the largest headings. Letter-spacing stays at -0.02em — never tighter; cramped letters read as a defect, not "designed".
- **Headline** (700, 1.5rem/24px, 1.2): Section headings and page-header titles.
- **Title** (600, 1.125rem/18px, 1.25): Card titles, panel headers (`leading-none tracking-tight`).
- **Body** (400, 0.875rem/14px, 1.5): Default text. Cap prose at 65–75ch; data tables may run denser.
- **Label** (500, 0.875rem/14px): Form labels, button text, nav items.

### Named Rules
**The Fixed-Scale Rule.** Type sizes are a fixed rem scale, not `clamp()`. Users view product UI at consistent DPI; a heading that shrinks inside a sidebar looks worse, not better.

**The No-Eyebrow Rule.** No tiny uppercase tracked eyebrow above sections. The 2023-era kicker is an AI tell. Lead with the heading itself.

## 4. Elevation

Flat by default, soft on state. Surfaces rest flat — separated by the `#E5E8EB` hairline border and tonal layering (Canvas → Surface White), not by drop shadows. Shadow appears as a *response to state*: cards lift from `shadow-sm` to `shadow-md` on hover, modals and dropdowns earn real elevation because they sit above everything. Depth conveys interaction and stacking, never decoration.

### Shadow Vocabulary
- **Resting** (`box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05)` — Tailwind `shadow-sm`): Cards and panels at rest, paired with a hairline border.
- **Hover/Lift** (`box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1)` — `shadow-md`): Interactive cards on hover via `transition-shadow`.
- **Overlay** (dialog/dropdown shadows from Radix): Modals, popovers, dropdowns that float above the surface.

### Named Rules
**The Flat-By-Default Rule.** A surface is flat at rest. If something has a resting shadow heavier than `shadow-sm`, it's either floating (modal, dropdown) or it's wrong.

**The No Ghost-Card Rule.** Never pair a 1px border with a wide soft drop shadow (blur ≥ 16px) on the same card or button as decoration. Pick one: the hairline border, or a defined shadow.

## 5. Components

### Buttons
- **Shape:** Rounded (`rounded-xl` ≈ 12px default; `rounded-lg` ≈ 8px on `sm`). Tactile and confident, with `active:scale-[0.98]` press feedback and `transition-all duration-200`.
- **Primary:** Service Orange fill, white text, `shadow-sm`; hover → Counter Orange (`#E55A2B`). Sizes: `sm` h-8, `md` h-10, `lg` h-12, plus a square `icon` variant.
- **Secondary:** Muted fill (`bg-muted`), foreground text, hover darkens.
- **Outline:** Transparent on background, `border-input`, foreground text; hover fills with accent.
- **Ghost:** No fill, muted-foreground text; hover gets accent background. **Danger:** destructive fill. **Link:** orange text, underline on hover.
- **Focus:** `focus-visible:ring-2 ring-ring ring-offset-2`. **Loading:** inline spinner replaces leading content, button disabled. **Disabled:** `opacity-50`, pointer-events off.

### Cards / Containers
- **Corner Style:** `rounded-2xl` (24px) — the signature soft container radius. Do not exceed this on cards.
- **Background:** Surface White (`bg-card`) on the Canvas.
- **Border:** Hairline (`border-border`). **Shadow Strategy:** `shadow-sm` at rest; storefront cards add `hover:shadow-md`.
- **Internal Padding:** `p-6` (24px); header/content/footer share the 6-unit rhythm.
- **Never nest cards.** A card inside a card is always wrong — use spacing, dividers, or tonal shift instead.

### Inputs / Fields
- **Style:** `rounded-xl`, `border-input`, `bg-background`, `px-4 py-3`, height 2.75rem (h-11). Placeholder uses muted-foreground at full body contrast.
- **Focus:** `ring-2 ring-ring` with `border-transparent` (admin) / tenant-tinted ring on storefront (`.input-field`).
- **Disabled:** `opacity-50`, `cursor-not-allowed`.

### Badges
- **Style:** `rounded-full`, `px-2.5 py-0.5`, `text-xs font-medium`, borderless.
- **Variants:** default (muted), success/warning/danger/info as tinted-bg + saturated-text pairs, secondary, outline. Dark-mode aware.

### Navigation
- **Admin sidebar:** Surface White, `w-64` expanded / `w-[72px]` collapsed, `hidden lg:flex`. Active item carries the orange accent (text + tinted background); groups filtered by plan module AND role permission. Mobile: full-screen overlay (`fixed inset-0 z-50 lg:hidden`) with `animate-slide-in-left`.
- **States:** default muted-foreground, hover accent background, active orange.

### Skeletons
- **Shimmer loaders** (`.skeleton-shimmer`, 1.5s sweep) for content loading — never a spinner stranded in the middle of content.

## 6. Do's and Don'ts

### Do:
- **Do** keep the body background a true neutral off-white (`#FAFAFA`); carry warmth through the orange accent, type, and food imagery.
- **Do** use `var(--tenant-primary)` on every customer-facing surface so multi-tenant theming works.
- **Do** ship every interactive component with all states: default, hover, focus-visible, active, disabled, loading, error.
- **Do** keep one consistent component vocabulary across admin and storefront — same button shape, same form controls, same icon style (`lucide-react`, `w-5 h-5` standard).
- **Do** use skeleton shimmer for loading and empty states that teach the interface.
- **Do** cap card radius at `rounded-2xl` (24px) and button radius at `rounded-xl` (12px).
- **Do** keep display letter-spacing at -0.02em; never tighter.

### Don't:
- **Don't** make it look like a cluttered legacy POS — dated, gray, dense enterprise restaurant software. Density is earned, not default.
- **Don't** ship the generic AI/SaaS template: identical icon-heading-text card grids, gradient-text heroes, hero-metric clichés, or a tiny uppercase tracked eyebrow above every section.
- **Don't** over-design into gimmicky, toy-like, or overly cute UI that undermines operator trust mid-service.
- **Don't** go cold and corporate — sterile enterprise with no warmth or hospitality character.
- **Don't** tint the canvas warm into cream/sand/parchment (the saturated AI default). Off-white at near-zero chroma only.
- **Don't** use `background-clip: text` gradient text, decorative glassmorphism, or `border-left`/`border-right` > 1px colored side-stripes on cards, list items, or alerts.
- **Don't** nest cards, or pair a 1px border with a wide soft drop shadow on the same element.
- **Don't** hardcode `#FF6B35` into storefront components — it breaks tenant theming.
