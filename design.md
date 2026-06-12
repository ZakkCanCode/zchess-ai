# zchess-ai Design System

## Vibe
Dark, sleek, premium. Think a high-end chess app — obsidian surfaces, subtle cyan glow, no clutter. Every element should feel deliberate and focused.

## Color Tokens (Tailwind)
| Token | Hex | Use |
|---|---|---|
| `background` | `#0a0a0a` | Page/app background |
| `surface` | `#111111` | Cards, panels |
| `elevated` | `#1a1a1a` | Modals, dropdowns, hover states |
| `border` | `#1e1e1e` | Dividers, input borders |
| `accent` | `#00d4ff` | CTAs, highlights, active states |
| `accent-hover` | `#00aacc` | Hover state for accent elements |
| `primary` | `#f5f5f5` | Primary text |
| `muted` | `#888888` | Secondary text, labels, placeholders |
| `success` | `#22c55e` | Wins, positive states |
| `error` | `#ef4444` | Losses, destructive actions |

## Shadows
- `shadow-card` — subtle cyan ambient on cards
- `shadow-card-hover` — stronger glow on hover
- `shadow-glow` — accent glow for focused/active elements

## Typography
- Font: **Inter** (via `font-sans`)
- Hierarchy: weight + size only, no decorative fonts
- Keep text tight — chess UI is information-dense

## Border Radius
- Buttons: `rounded-btn` (6px) — slightly sharp, not bubbly

## Component Rules
- No component library installed yet — raw Tailwind only
- When adding shadcn/ui, install via the shadcn MCP and reference this file for overrides
- All new components should default to `bg-surface` with `border border-border`
- Interactive elements get `hover:bg-elevated` transitions

## Stack
- React 18 + Vite
- Tailwind CSS v3
- chess.js + react-chessboard (board rendering)
- Stockfish (engine)
- Zustand (state)
- Recharts + D3 (analytics)

## Design Reference Tools
When designing new features, use these resources:

**shadcn MCP** — component library with design.md integration. Install the MCP, reference this file for custom tweaks.

**mobbin.com** — real app design patterns from top apps. Paste a screenshot and replicate the flow for chess/game UIs.

**refero.design** — style references that convert well. Use for chess dashboard, game review, and analytics screens.

**godly.website** — curated internet design. Reference for the overall aesthetic — match the dark/premium vibe.

## Design Principles
1. Information first — the board is always the hero
2. Muted chrome — UI scaffolding should recede, not compete
3. Accent sparingly — `#00d4ff` is for one focus point per screen
4. Motion minimal — transitions for state changes only, no decoration
