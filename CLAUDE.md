# CLAUDE.md — Al Qua'a Interactive Map

## Project Overview

A bilingual (English/Arabic) interactive web map showcasing points of interest (POIs) in Al Qua'a, Abu Dhabi. Features include stargazing locations, heritage sites, recreation areas, and desert adventures rendered on a MapLibre GL map with category filtering and a responsive sidebar.

## Architecture

**Monorepo** with three directories sharing a single `package.json`:

```
client/          → React frontend (Vite)
server/          → Express production server
shared/          → Code shared between client and server
```

- **Frontend**: React 18 + TypeScript + Vite + TailwindCSS v4 + Shadcn UI
- **Backend**: Express static file server (serves built frontend in production)
- **Mapping**: MapLibre GL JS with GeoJSON data (`client/public/data/al-quaa-poi.geojson`)
- **Routing**: Wouter (lightweight client-side router)
- **i18n**: Custom context-based system with RTL support (`LanguageContext` + `translations.ts`)
- **Theming**: `ThemeProvider` context with light/dark mode via `next-themes`

## Key Commands

```bash
pnpm install          # Install dependencies (pnpm is required)
pnpm dev              # Start Vite dev server on port 3000
pnpm build            # Build client (Vite) + server (esbuild) → dist/
pnpm start            # Run production server (NODE_ENV=production)
pnpm check            # TypeScript type-check (tsc --noEmit)
pnpm format           # Format all files with Prettier
```

## Project Structure

```
client/src/
├── components/
│   ├── ui/              # Shadcn UI components (do not edit manually)
│   ├── MapView.tsx      # MapLibre GL map with markers and popups
│   ├── Sidebar.tsx      # Filter controls, POI list, language toggle
│   └── ErrorBoundary.tsx
├── contexts/
│   ├── ThemeContext.tsx  # Light/dark theme provider
│   └── LanguageContext.tsx  # EN/AR language + RTL direction
├── hooks/
│   ├── useComposition.ts   # IME composition handling
│   ├── useMobile.tsx       # Mobile breakpoint detection
│   └── usePersistFn.ts     # Persistent function ref wrapper
├── lib/
│   ├── utils.ts         # cn() utility (clsx + tailwind-merge)
│   └── translations.ts  # All UI strings (en/ar)
├── pages/
│   ├── Home.tsx         # Main page: loads GeoJSON, manages filters
│   └── NotFound.tsx
├── App.tsx              # Root: providers + router
├── main.tsx             # Entry point
├── const.ts             # App constants (re-exports from shared)
└── index.css            # Global styles + Tailwind imports

server/
└── index.ts             # Express server serving dist/public

shared/
└── const.ts             # Constants shared between client/server
```

## Code Conventions

### TypeScript
- Strict mode enabled (`"strict": true`)
- No `any` types — use proper interfaces
- Interfaces for all component props and data structures
- Path aliases: `@/` → `client/src/`, `@shared/` → `shared/`

### React Patterns
- Functional components only (no class components except ErrorBoundary)
- React Context for global state (theme, language) — no Redux/Zustand
- Custom hooks in `hooks/` directory with `use` prefix
- `useCallback` for event handlers passed as props
- Props interfaces defined in the same file as the component

### Styling
- TailwindCSS v4 utility classes (no CSS modules)
- Shadcn UI components in `client/src/components/ui/` — these are generated and should not be manually edited
- CSS custom properties for theming (oklch color space)
- Class Variance Authority (CVA) for component variants
- `cn()` helper from `lib/utils.ts` for conditional class merging

### Formatting (Prettier)
- Double quotes, semicolons, trailing commas (ES5)
- 2-space indentation, 80-char print width
- `arrowParens: "avoid"`, LF line endings
- Run `pnpm format` before committing

### Naming
- **Components/Pages**: PascalCase files and exports (`MapView.tsx`)
- **Hooks/Utils**: camelCase (`useLanguage`, `useMobile`)
- **Constants**: UPPER_SNAKE_CASE (`COOKIE_NAME`, `ONE_YEAR_MS`)
- **CSS classes**: Tailwind utilities; custom classes in kebab-case

### Bilingual Support
- All user-visible strings go in `client/src/lib/translations.ts`
- Both `en` and `ar` keys must always be provided
- Use `useLanguage()` hook: `const { language, t } = useLanguage()`
- Access strings via `t.key` (e.g., `t.title`, `t.categories.stargazing`)
- RTL direction is handled automatically by `LanguageContext`

## Data Format

POI data is stored in `client/public/data/al-quaa-poi.geojson` as a GeoJSON FeatureCollection. Each feature has:

```typescript
interface POI {
  id: number;
  geometry: { type: "Point"; coordinates: [longitude, latitude] };
  properties: {
    name_en: string;
    name_ar: string;
    category: string;       // stargazing | town | recreation | services | culture | activities | accommodation
    description_en: string;
    description_ar: string;
    links: string[];
  };
}
```

## Category System

Seven POI categories with assigned colors in `MapView.tsx`:
- `stargazing` (#10b981) — Stargazing locations
- `town` (#f59e0b) — Town centers
- `recreation` (#3b82f6) — Recreation facilities
- `services` (#8b5cf6) — Government, healthcare
- `culture` (#ec4899) — Culture & heritage sites
- `activities` (#ef4444) — Desert activities
- `accommodation` (#14b8a6) — Places to stay

When adding a new category: update `categoryColors` in `MapView.tsx`, `categories` array in `Sidebar.tsx`, and both language objects in `translations.ts`.

## Testing

Vitest is installed but no tests exist yet. Test files should use `*.test.ts` / `*.test.tsx` pattern and are excluded from TypeScript compilation.

## Environment Variables

Defined in `.env` (see `.env.example`). Client-side variables must be prefixed with `VITE_`:
- `VITE_APP_ID` — Application identifier
- `VITE_APP_TITLE` — Displayed app title
- `VITE_APP_LOGO` — Logo URL
- `VITE_ANALYTICS_ENDPOINT` — Umami analytics endpoint
- `VITE_ANALYTICS_WEBSITE_ID` — Umami website ID

## Important Notes

- **Package manager**: pnpm (enforced via `packageManager` field). Do not use npm or yarn.
- **Patched dependency**: `wouter@3.7.1` has a local patch in `patches/`.
- **No ESLint**: Code quality relies on TypeScript strict mode + Prettier.
- **No CI/CD**: No automated pipelines — run `pnpm check` and `pnpm format` manually.
- **Map tiles**: Uses MapLibre demo tiles (`demotiles.maplibre.org`). For production, switch to a proper tile provider.
- **Build output**: `dist/public/` for client assets, `dist/index.js` for server bundle.
