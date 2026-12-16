# SoulMaps Design System

Reading this as: Private couple & close-circle live location mobile app for everyday partners in Indonesia, in a **Warm Intimate Couple** visual language (warm paper surfaces + signature tosca thread), dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

## Dials
- **Dial**: `ENERGY 2 / RHYTHM 2 / MOTION 2`
- **ENERGY 2 (Balanced)**: Warm, welcoming, unmistakably personal without loud novelty gradients or neon effects.
- **RHYTHM 2 (Consistent with intentional breaks)**: Each tab has its own focal composition (featured partner card in Circle, timeline + map cards in Routes, structured geofence cards in Places, clean settings groups in Account) rather than identical stacked lists.
- **MOTION 2 (Purposeful transitions)**: Native-thread sheet spring (`useNativeDriver: true`), reaction toast entrance/exit, and subtle press scale (`0.97`) on primary controls. No decorative loops.

## Identity Motif: Warm Paper + Tosca Thread
- Warm stone-alabaster canvas (`#F6F3EE`) paired with warm paper cards (`#FFFDF9`) and crisp `1px` stone borders (`#E6DFD5`) instead of sterile cool-grey iOS defaults (`#F2F2F7`).
- Signature **tosca** accent (`#0D9488` for non-text accents, rings, active borders, route lines; `#0B746A` for accessible AA text and filled button surfaces with white text).
- Deliberate radius hierarchy (R-11): `24px` sheet/modals, `18px` featured cards, `12px` buttons/inputs, `8px` status badges/chips, full circles for avatars and map FABs.
- Deliberate icon set (R-04): Filled `Ionicons` for active/primary states and outline `Ionicons` for inactive states (replacing thin-stroke Feather/Lucide defaults), plus `MaterialIcons` `my-location` for GPS recenter.

## Verified WCAG AA Color Palette (R-25, R-29)
| Token | Hex | Role | Verified Contrast |
|---|---|---|---|
| `canvas` | `#F6F3EE` | App background & sheet canvas | Base |
| `surface` | `#FFFDF9` | Card & tab bar surface | Base |
| `inset` | `#EFEAE1` | Inputs, pressed states, secondary fills | Base |
| `border` | `#E6DFD5` | Crisp 1px card/chrome borders | Structural |
| `borderStrong` | `#D5CCC0` | Dividers & active borders | Structural |
| `ink` | `#191816` | Primary headings & body text | 17.46:1 on surface, 16.03:1 on canvas (PASS) |
| `secondary` | `#47433D` | Supporting body text | 9.67:1 on surface (PASS) |
| `muted` | `#666057` | Captions, timestamps, inactive tabs | 6.12:1 on surface, 5.62:1 on canvas (PASS) |
| `tosca` | `#0D9488` | Non-text accent: rings, live dots, route lines, switch track | 3.69:1 on surface, 3.38:1 on canvas (PASS >= 3:1 non-text) |
| `toscaDeep` | `#0B746A` | Text links, active tab labels, filled primary buttons | 5.56:1 on surface, 5.64:1 white-on-fill (PASS) |
| `toscaSoft` | `#E3F4F1` | Soft badge/tile tint | 4.97:1 with `toscaDeep` text (PASS) |
| `danger` | `#B42D20` | SOS, destructive actions, low battery | 6.19:1 on surface, 5.50:1 on `dangerSoft`, 6.29:1 white-on-fill (PASS) |
| `dangerSoft` | `#FDECE9` | Soft destructive button/badge tint | Base |
