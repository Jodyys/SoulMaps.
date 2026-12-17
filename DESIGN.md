# SoulMaps Design System (Map-First / Bump-Inspired)

Reading this as: Private couple & close-circle live location mobile app for everyday partners in Indonesia. The map remains the primary surface; the information sheet and fixed bottom navigation use quiet white surfaces, clear type, and signature tosca. Dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

## Dials
- **Dial**: `ENERGY 2 / RHYTHM 2 / MOTION 2`
- **ENERGY 2 (Calm)**: Full-screen map dominates (~66% default viewport). Tosca marks the current location, active navigation, and primary actions; dark ink carries text. A white bottom bar stays legible over both map and sheet.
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
