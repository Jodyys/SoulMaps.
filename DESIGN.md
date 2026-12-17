# SoulMaps Design System (Map-First / Bump-Inspired)

Reading this as: Private couple & close-circle live location mobile app for everyday partners in Indonesia, in a **Map-First Bold** visual language (full-screen map hero, floating dark pill dock, flat card-free sheet, chunky typography, signature tosca), dial **ENERGY 3 / RHYTHM 2 / MOTION 2**.

## Dials
- **Dial**: `ENERGY 3 / RHYTHM 2 / MOTION 2`
- **ENERGY 3 (Bold)**: Full-screen map dominates (~66% default viewport), high-contrast `#111315` floating dock & primary ink, vibrant tosca `#0D9488` / `#14B8A6` accents, `800`-weight display headings.
- **RHYTHM 2**: Flat full-bleed rows with hairline dividers instead of repetitive boxed cards; each tab has one clear focal point.
- **MOTION 2**: Native-thread sheet spring (`useNativeDriver: true`), a short fade-through when switching tabs, reaction toast, tactile `0.96` press scale. Movement explains a state change and stays under 220 ms except the sheet spring. Android's Reduce Motion setting removes automatic transitions while preserving all content and actions.

## Verified WCAG AA Palette (R-25, R-29)
- `canvas` / `white`: `#FFFFFF` (clean flat sheet & screen surface)
- `soft`: `#F3F4F6` (subtle input & pill fill)
- `ink`: `#111315` (18.7:1 on white — PASS)
- `secondary`: `#4B5563` (7.5:1 on white — PASS)
- `muted`: `#59606B` (6.3:1 on white — PASS)
- `teal`: `#0B746A` (5.64:1 white-on-fill & 5.64:1 on white — PASS)
- `tealBright`: `#14B8A6` (active icon/dot on `#111315` dark dock — 8.1:1 PASS)
- `coral`: `#DC2626` / `#B42D20` (SOS & danger — PASS)
