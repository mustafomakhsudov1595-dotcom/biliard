# Design System

Source of truth: `packages/design-tokens/src/tokens.css`; logo: `packages/design-tokens/brand/logo-full.png`.
Brand tagline (uz): **Sizning tanlovingiz. Bizning imkoniyatimiz.** (EN master: "Your Market. Your Choice. Your Future.")
- Palette: Graphite #171923, White, Violet #6D5CE7 (deep #3D1FD1 only for logo-style emphasis), Surface #F3F4F7. Single violet accent; no decorative gradients beyond the logo.
- Type: Manrope (Cyrillic + Latin incl. oʻ gʻ). Prices use tabular numerals, weight 700. UZS format: `1 250 000 soʻm`.
- Spacing 8px grid; radius 8/12/16; shadows subtle (2 levels); motion ≤160ms, respects `prefers-reduced-motion`.
- Components (packages/ui): Button, Input, Select, Badge (Verified only from real seller.verifiedAt), ProductCard, PriceTag, Rating (verified reviews only), Skeleton, EmptyState, ErrorState, Toast, Modal, Tabs, DataTable, Stepper, StatusTimeline.
- Every screen ships loading/empty/error/success/disabled/validation states. WCAG AA contrast, keyboard focus ring `2px violet`.
- Telegram: MainButton/BackButton, theme params, safe-area insets, min tap target 44px.
