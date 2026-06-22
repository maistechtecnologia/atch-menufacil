# Product

## Register

product

## Users

Two distinct audiences share one codebase:

- **Restaurant operators & staff** (admin panel, POS, KDS, dashboards). They work under time pressure — taking orders, firing tickets to the kitchen, managing the menu, tracking deliveries, reading reports. Often on shared/tablet screens during a rush. Their job: run the restaurant fast and without mistakes.
- **Diners / customers** (storefront, menu, checkout, order tracking, loyalty, reservations). They browse a tenant-branded menu, order, pay, and track. Often on mobile, sometimes at a table via QR. Their job: order food easily and feel taken care of.

The platform is **multi-tenant** — each restaurant gets its own branding (tenant primary color via CSS variables) on the customer-facing surface, while the admin surface keeps a consistent MenuFacil identity.

## Product Purpose

MenuFacil is a restaurant SaaS that runs the whole loop: operators manage menu, orders, kitchen, delivery, loyalty, and reporting; customers discover, order, pay, and track. Success looks like a tool staff trust during the busiest service of the week and a storefront a first-time diner can complete an order on without a second thought. The interface should disappear into the task on both sides.

## Brand Personality

Balanced: **warm + efficient**. Appetizing and inviting for diners; calm, fast, and trustworthy for operators. Three words: **hospitable, dependable, sharp**. The signature orange (`#FF6B35`) carries the warmth and appetite; structure, restraint, and speed carry the trust. Voice is friendly but never cutesy — confident hospitality, not a toy.

## Anti-references

- **Cluttered legacy POS** — no dated, dense, gray enterprise restaurant-software look (old iPad POS systems). Density is earned, not default.
- **Generic AI/SaaS template** — no cookie-cutter dashboards: identical card grids, gradient-text heroes, tiny uppercase tracked eyebrows above every section, hero-metric clichés.
- **Over-designed / playful** — no gimmicky, toy-like, or overly cute UI that undermines operator trust mid-service.
- **Cold & corporate** — no sterile, impersonal enterprise feel stripped of warmth or hospitality character.

## Design Principles

1. **The tool disappears into the task.** Operators are in flow under pressure; every screen optimizes for the primary action, not for showing off. Earned familiarity over novelty.
2. **Warmth for diners, calm for operators.** The same brand, two postures — appetizing and reassuring on the storefront; quiet, dense, and fast in the admin. Save delight for moments, not pages.
3. **Trust is built on consistency.** One button vocabulary, one form-control set, one icon style across every screen. A "save" that looks different in two places means one is wrong.
4. **Every state is designed.** Hover, focus, active, disabled, loading, error, empty — shipped together. Empty states teach the interface; skeletons over mid-content spinners.
5. **Multi-tenant by construction.** Customer-facing surfaces theme through tenant CSS variables (`--tenant-primary`); never hardcode brand color into storefront components.

## Accessibility & Inclusion

No formal WCAG commitment requested. Follow Impeccable's sensible defaults: body text ≥4.5:1 contrast (large text ≥3:1), visible keyboard focus states, and a `prefers-reduced-motion` alternative for every animation. Given POS/KDS use during service, favor legible type and comfortable touch targets where it costs nothing.
