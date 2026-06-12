# AgroDirecto — Project Context

> Initialized by SDD on 2026-05-29. Update this file when significant stack or convention changes occur.

---

## Project Overview

**AgroDirecto** is a React Native mobile marketplace app targeting the Bolivian agricultural market (focus: Santa Cruz). It connects three user roles: **producers** (farmers selling crops), **buyers** (companies purchasing in bulk), and **carriers** (logistics/transport providers).

- **Language**: All UI strings and error messages are in **Rioplatense/Bolivian Spanish**
- **Market**: Bolivia — currency is **BOB (Bolivianos)**
- **Target region**: Santa Cruz (geolocation references this city/region)
- **Status**: Active development, MVP phase (auth + profiles + publications working)

---

## Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Framework | Expo (React Native) | ~54.0.33 |
| Runtime | React Native | 0.81.5 |
| UI Library | React | 19.1.0 |
| Language | TypeScript | ~5.9.2 (strict mode) |
| Navigation | @react-navigation/native + native-stack + stack | ^7.x |
| Forms | react-hook-form + @hookform/resolvers | ^7.72.1 / ^5.2.2 |
| Validation | zod | ^4.3.6 |
| Backend | Supabase (self-hosted via Docker / Supabase CLI) | @supabase/supabase-js ^2.101.1 |
| Auth storage | @react-native-async-storage/async-storage | 2.2.0 |
| Secure store | expo-secure-store | ~15.0.8 |
| Maps | react-native-maps | 1.20.1 |
| Location | expo-location | ~19.0.8 |
| Image picker | expo-image-picker | ~17.0.11 |
| Storage upload | base64-arraybuffer | ^1.0.2 |
| SVG | react-native-svg | 15.12.1 |
| Gradients | expo-linear-gradient | ~15.0.8 |
| New Arch | Enabled (`newArchEnabled: true` in app.json) | — |

---

## Data Layer — Local Self-Hosted Supabase

The project runs **Supabase locally in Docker** via the Supabase CLI.

- **Config**: `supabase/config.toml` — `project_id = "AgroDirecto"`
- **API port**: 54321 (HTTP, no TLS locally; http:// allowed in `__DEV__`)
- **DB port**: 54322 (PostgreSQL 17)
- **Studio port**: 54323
- **Storage bucket**: `publication-images` (public, 50MiB, image/* only)

### Migrations

- All schema changes live in `supabase/migrations/` as timestamped SQL files
- Current migration: `supabase/migrations/20260529200033_init_marketplace_schema.sql`
- Reference schema docs: `docs/software/modelo-datos-marketplace-supabase.sql`
- **Rule**: New DB changes MUST be added as new migrations via `supabase migration new <name>`. Never edit existing migration files.

### Supabase Client

`src/lib/supabase.ts` — creates the client from `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY`. In dev (`__DEV__`), `http://` URLs are allowed. In production, `https://` is required (iOS enforces it).

### DB Tables (from schema)

| Table | Description |
|-------|-------------|
| `profiles` | Base user profile (all roles) — id = auth.users.id |
| `producer_profiles` | Extended profile for producers |
| `buyer_profiles` | Extended profile for buyers |
| `carrier_profiles` | Extended profile for carriers |
| `product_publications` | Crop/product listings by producers |

---

## Directory Structure

```
AgroDirecto/
├── App.tsx                    # Root component — wraps AuthProvider + NavigationContainer
├── index.ts                   # Expo entry point
├── app.json                   # Expo config (permissions, scheme: "agrodirecto")
├── package.json
├── tsconfig.json              # strict: true, extends expo/tsconfig.base
├── supabase/
│   ├── config.toml            # Local Supabase CLI config
│   └── migrations/            # SQL migration files (source of truth for DB schema)
├── docs/
│   ├── software/
│   │   ├── modelo-datos-marketplace-supabase.sql  # Reference schema
│   │   ├── analisis-cumplimiento-marketplace.md
│   │   └── roadmap-geolocalizacion.md
│   └── pmi/                   # Project management docs
├── src/
│   ├── lib/
│   │   └── supabase.ts        # Supabase client singleton
│   ├── context/
│   │   └── AuthContext.tsx    # Auth + profile state (session, user, profile, isLoading)
│   ├── services/
│   │   ├── authService.ts     # Auth CRUD + profile CRUD (register, login, logout, getProfile, updateProfile)
│   │   └── publicationService.ts  # Product publication CRUD + image upload
│   ├── types/
│   │   └── auth.ts            # All domain types (UserRole, Profile, PublicationForm, etc.)
│   ├── navigation/
│   │   ├── RootNavigator.tsx  # Auth gate — routes to AuthNavigator or AppNavigator
│   │   ├── AuthNavigator.tsx  # Login + Register screens
│   │   ├── AppNavigator.tsx   # Role-based navigator dispatcher
│   │   ├── ProducerNavigator.tsx
│   │   ├── BuyerNavigator.tsx
│   │   ├── CarrierNavigator.tsx
│   │   └── roleNavigation.ts  # Role → navigator mapping
│   ├── screens/
│   │   ├── auth/
│   │   │   ├── LoginScreen.tsx
│   │   │   └── RegisterScreen.tsx
│   │   ├── app/
│   │   │   ├── ProducerHomeScreen.tsx
│   │   │   ├── BuyerHomeScreen.tsx
│   │   │   ├── CarrierHomeScreen.tsx
│   │   │   ├── ProfileScreen.tsx
│   │   │   ├── EditProfileScreen.tsx
│   │   │   ├── ProducerPublicationsScreen.tsx
│   │   │   └── EditPublicationScreen.tsx
│   │   └── splash/
│   │       └── SplashScreen.tsx
│   ├── components/
│   │   ├── auth/
│   │   │   └── RoleGuard.tsx  # Restricts access by role
│   │   ├── common/
│   │   │   └── RoleIcon.tsx
│   │   ├── form/
│   │   │   └── SelectField.tsx
│   │   ├── home/
│   │   │   └── RoleHomeLayout.tsx
│   │   └── layout/
│   │       └── AppShell.tsx
│   ├── theme/
│   │   └── index.ts           # colors, spacing, radius — canonical design tokens
│   ├── data/
│   │   └── profileOptions.ts  # Static option lists (dropdowns, selects)
│   └── utils/
│       ├── authRedirect.ts    # Deep link URL builder for email confirmation
│       ├── geo.ts             # Geolocation utilities
│       ├── permissions.ts     # Expo permissions helpers
│       ├── profileCompletion.ts  # Profile completeness check logic
│       ├── roles.ts           # Role display/mapping helpers
│       └── scale.ts           # sx/sy responsive scaling (portrait-only)
└── openspec/                  # SDD artifacts (this directory)
    ├── project.md             # This file — project context
    ├── changes/               # Change proposals + specs + tasks per feature
    └── specs/                 # Standalone spec documents (if needed)
```

---

## Conventions

### Service Layer
- All Supabase access goes through `src/services/*Service.ts` files — never call `supabase.from(...)` directly from screens or components
- Services export a single named object (e.g. `authService`, `publicationService`)
- Services throw `Error` (never return error objects)
- Error messages from Supabase are translated to Spanish via `translateAuthError()`

### State Management
- Global state via React Context (`src/context/`) — currently only `AuthContext`
- No Redux, no Zustand — context + local state only
- `useAuth()` hook exposes: `session`, `user`, `profile`, `isLoading`, `profileMissing`, `logout`, `refreshProfile`

### Forms
- All forms use `react-hook-form` with `@hookform/resolvers/zod`
- Form schemas defined with zod v4 (`z.object(...)`)
- Form field values are always `string` (even numeric fields) — services normalize to numbers with `normalizeNumber()`

### Types
- All domain types live in `src/types/auth.ts` (will grow with more feature types)
- Strict TypeScript — no `any` except in catch blocks
- `UserRole`: `'producer' | 'buyer' | 'carrier'`
- `PublicationStatus`: `'draft' | 'published' | 'paused' | 'sold_out'`

### Navigation
- Role-based navigation: each role has its own Navigator (`ProducerNavigator`, `BuyerNavigator`, `CarrierNavigator`)
- `RootNavigator` handles auth gate + splash + error state (orphan user)
- Deep link scheme: `agrodirecto://auth/callback` (email confirmation flow)

### Theme / Design Tokens
- All colors, spacing, radius defined in `src/theme/index.ts`
- Primary brand color: olive (`#647B2A`)
- CTA buttons: gold (`#D4A900`)
- Background: `bgMain` (`#F5F1E6`)
- Responsive scaling: `sx()` (horizontal) and `sy()` (vertical) from `src/utils/scale.ts`
- Portrait-only app (`orientation: "portrait"` in app.json)

### Storage / Images
- Supabase Storage bucket: `publication-images` (public)
- Upload path pattern: `{userId}/{timestamp}-{random}.{ext}`
- Image upload supports base64 (preferred) or ArrayBuffer fetch fallback

### Internationalization
- All UI strings in **Bolivian/Rioplatense Spanish** — voseo ("registrate", "cerrá", "usá")
- No i18n library — strings are hardcoded in Spanish
- Error messages are translated manually in `translateAuthError()`

### Currency
- Default: `BOB` (Bolivianos) — hardcoded fallback in `publicationService.ts`

---

## Testing Status

```
has_test_runner: false
test_command: null
strict_tdd: false
```

There is no test runner or testing framework in `package.json`. No `jest`, `vitest`, `@testing-library/react-native`, or test scripts exist. Strict TDD mode is NOT applicable.

---

## Key Constraints & Gotchas

1. **Local Supabase URL**: In dev, `EXPO_PUBLIC_SUPABASE_URL` points to `http://127.0.0.1:54321` or LAN IP. The client explicitly allows `http://` in `__DEV__` mode — this is intentional for Docker dev.
2. **No test script**: Running `npm test` or similar will fail — there is no test configuration.
3. **New Arch enabled**: `newArchEnabled: true` — ensure any native module additions are compatible with the new architecture.
4. **Profile creation timing**: If Supabase requires email confirmation (`enable_confirmations = true`), the profile row is created on login, not on register. `ensureProfileForUser()` handles idempotent creation.
5. **Role-extended profiles**: Profiles have a base `profiles` table + role-specific table (`producer_profiles`, `buyer_profiles`, `carrier_profiles`). `loadRoleProfile` + `saveRoleProfile` handle the fan-out pattern.
6. **Migrations are append-only**: Never edit existing migration files. Use `supabase migration new <name>` for all schema changes.
7. **isMissingRelationError**: Services detect missing table errors (schema cache / relation not found) and surface human-readable Spanish messages — useful during local dev when migrations haven't run yet.
8. **Portrait-only**: `orientation: "portrait"` — no landscape layout needed.
9. **Android edge-to-edge**: `edgeToEdgeEnabled: true` + `predictiveBackGestureEnabled: false` in app.json.
