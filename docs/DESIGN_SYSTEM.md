# DESIGN SYSTEM — MRU–QuantaNova

**Version:** 0.2.0 (Phase 2)  
**Design Philosophy:** Editorial university research institution — restrained, precise, high-contrast, and functional.

## 1. Strict Colour Palette

Only the six approved brand hex values (plus calibrated low-opacity surface/border derivations) are permitted:

| Token | CSS Variable | Hex | Role |
| :--- | :--- | :--- | :--- |
| Deep Black | `--qn-black` | `#101010` | Primary canvas, inset inputs |
| Charcoal | `--qn-charcoal` | `#252525` | Borders, dividers, secondary button fills |
| Metallic Gold | `--qn-gold` | `#B89A5A` | Primary actions, active indicators, eyebrows |
| Champagne Gold | `--qn-champagne` | `#D8BD83` | Focus rings, highlights, active links |
| Off White | `--qn-white` | `#F5F5F5` | Primary headings and body text |
| Neutral Grey | `--qn-grey` | `#A3A3A3` | Captions, secondary copy, muted labels |

## 2. Typography

- **Headings (`--font-display`):** `Manrope` (`500`, `600`, `700`, `800`), `-0.02em` tracking.
- **Interface & Body (`--font-sans`):** `Inter` (`400`, `500`, `600`, `700`).
- **Codes & Telemetry (`font-mono`):** System monospace for membership codes, student IDs, and correlation IDs.

## 3. Reusable Component Inventory (`frontend/src/components/ui/`)

- `Button` (`primary`, `secondary`, `outline`, `ghost`; `sm`/`md`/`lg`; `loading` spinner)
- `Card` (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`)
- `SectionHeading` (eyebrow, title, subtitle, fine gold gradient rule)
- `Badge` (`gold`, `champagne`, `charcoal`, `outline`)
- `FormField`, `Input`, `Textarea`, `Checkbox` (`aria-invalid`, `aria-describedby`, `role="alert"` errors)
- `Select`, `Dropdown` (`aria-haspopup`, `aria-expanded`, Escape & outside-click dismissal)
- `Modal` (`role="dialog"`, `aria-modal="true"`, Escape dismissal, focus restoration)
- `Spinner`, `Skeleton`, `LoadingState`
- `ToastProvider` + `ToastViewport` (`aria-live="polite"` notifications)
- `Pagination` (`aria-current="page"`, prev/next bounds)
- `Table` (responsive horizontal scroll, semantic `<th>` scope, integrated `LoadingState`/`EmptyState`)
- `EmptyState`, `ErrorState` (with correlation ID & retry callback)
- `Breadcrumbs` (`<nav aria-label="Breadcrumb">`)

## 4. Scientific Visual Elements (`frontend/src/components/quantum/`)

- `QuantumOrbital` — Concentric elliptical orbits with slow CSS rotation (`64s`/`88s`) automatically disabled when `prefers-reduced-motion: reduce` is enabled.
- `ScientificLinePattern` — `48px` precision coordinate grid with subtle gold radial vignette.
- `ParticleLattice` — Static, zero-CPU vector node lattice.
- `TechnicalDiagram` — Accessible SVG architecture schematic.
- `MediaFrame` — Calibrated `16/9`, `4/3`, and `1/1` media container.

## 5. Three Interface Layouts (`frontend/src/layouts/`)

1. **`PublicLayout`:** Sticky glass-free top `Navbar` (primary links + "More" dropdown + mobile drawer covering all 12 sections), skip-to-content link, and 4-column institutional `Footer`.
2. **`StudentLayout`:** Left persistent/drawer navigation (`Dashboard`, `Membership`, `Events`, `My Teams`, `Profile`), breadcrumb bar, and workspace badge.
3. **`AdminLayout`:** Role-grouped sidebar (`Overview`, `Operations`, `Content & Research`, `Governance`), breadcrumb bar, and active role badge.

## 6. Responsive Breakpoints

Tested across Tailwind breakpoints:
- **Mobile:** `< 640px`
- **Tablet:** `640px – 1023px` (`sm` / `md`)
- **Laptop:** `1024px – 1279px` (`lg`)
- **Desktop:** `1280px – 1535px` (`xl`)
- **Large Desktop:** `>= 1536px` (`2xl`)
