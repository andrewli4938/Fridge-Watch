# FridgeWatch frontend

This is the shared React + TypeScript project for the team's frontend work.
It uses Vite and is configured for shadcn/ui. `App` currently returns `null`, so
opening the site displays an intentionally blank page.

## Run locally

Use Node.js 22.12 or newer and npm. Setup was verified with Node.js 22.21.1.
From the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).
`npm ci` installs the versions recorded in `package-lock.json`; commit that file
when dependencies change. Do not commit `node_modules` or `dist`.

## What was bootstrapped

| Part | Purpose |
| --- | --- |
| React and React DOM | Define UI components and mount them into the browser page. |
| TypeScript | Check component props and other types before building. Strict checking is enabled. |
| Vite and its React plugin | Run the development server, update the page while editing, and build production assets. |
| Tailwind CSS and its Vite plugin | Compile utility classes used to style shadcn components. |
| shadcn/ui | Provide editable component source and shared theme configuration. The initializer uses the Nova preset, Base UI, and neutral colors. |
| Oxlint | Check code for common mistakes, including React hook rules. This is supplied by the current Vite starter. |

The shadcn initializer installed `@base-ui/react` for component behavior,
`class-variance-authority` for variants such as button size, `cn` for combining
class names, `lucide-react` for icons, `tw-animate-css` for animation utilities,
and a locally bundled Geist variable font. The `shadcn` package provides the
CLI and the shared CSS imported by the theme. These are setup dependencies;
only the generated Button primitive is present so far.

## Files to understand

| File | Responsibility |
| --- | --- |
| `index.html` | Provides the root HTML element and loads the React entry point. |
| `src/main.tsx` | Mounts `App`, imports global styles, and enables React StrictMode development checks. |
| `src/App.tsx` | Root component, currently empty; uses a named export per team rules. |
| `src/index.css` | Tailwind imports, shadcn color/radius tokens, font, and light/dark theme definitions. No theme switcher is implemented. |
| `src/components/ui/Button.tsx` | Generated shadcn Button, available for future screens but not mounted in the empty app. |
| `src/lib/utils.ts` | Shared `cn` export for combining component class names. |
| `components.json` | Tells the shadcn CLI which style, CSS file, and component paths to use. |
| `vite.config.ts` | Enables React and Tailwind and resolves `@/` imports to `src/`. |
| `tsconfig*.json` | Configure TypeScript for app code and Vite configuration, including the matching import alias. |
| `.oxlintrc.json` | Linter configuration inherited from the Vite React starter. |
| `package.json` / `package-lock.json` | Dependency declarations, scripts, and reproducible installation versions. |
| `.env.example` | Example `VITE_API_URL` for future backend integration. No API client is implemented yet. |
| `.gitignore` | Excludes installed packages, build output, and local environment files. |

The rendering sequence is `index.html` → `src/main.tsx` → `src/App.tsx`.
The `@/` alias is configured for both TypeScript and Vite so the editor and
running app resolve imports consistently.

## Add components during feature work

Run commands inside `frontend/`, using the project's installed shadcn CLI:

```bash
npx shadcn add input
```

The CLI writes component source into `src/components/ui/` and installs any
required dependencies. Review its changes and follow the team's dependency
coordination rules. Generated files normally use lowercase names; rename them
to PascalCase and update their imports to follow this repo's component naming
rules. The initial `button.tsx` was renamed to `Button.tsx`, its props were given
an interface, and its unused variant export was removed to keep React refresh
linting clean. Its styling and behavior remain the generated defaults.

The existing button can be imported as:

```tsx
import { Button } from '@/components/ui/Button'
```

Feature pages can later go in `src/pages/`; shared application components such
as the banner and delete control belong in `src/components/`, following the
sprint assignments. Those features have not been created by this bootstrap.

## Environment configuration

When backend integration starts, copy `.env.example` to `.env.local` and set
`VITE_API_URL` to the backend URL. Restart Vite after changing it. Variables
prefixed with `VITE_` are exposed to the browser and must not contain secrets.
The example URL is configuration only; the empty app does not make requests.

## Checks

```bash
npm run lint       # Static lint checks
npm run typecheck  # TypeScript checks without a production bundle
npm run build     # TypeScript checks followed by production output in dist/
npm run preview   # Serve the existing production build locally
```

Build and lint checks do not replace manual browser verification for future
interactive components or API integration. No business logic tests are needed
for this empty scaffold; backend and feature testing remain separate tasks.

## Bootstrap commands and adjustments

The initial setup used:

```bash
npm create vite@latest frontend -- --template react-ts --no-interactive
cd frontend
npm install
npm install tailwindcss @tailwindcss/vite
# Configure the Tailwind plugin, CSS import, and TypeScript/Vite aliases first.
npx --yes shadcn@latest init --template vite --preset nova --base base --no-monorepo --yes
```

The Vite demo, images, favicon, and demo CSS were removed. The project was named
`fridgewatch-frontend`, strict type checking and a `typecheck` script were added,
and `App` was converted to an empty named-export component. Environment ignore
rules and a public configuration example were added. The root README links to
these instructions. Teammates should use `npm ci`, not repeat the bootstrap.

Official references: [Vite](https://vite.dev/guide/) and
[shadcn with Vite](https://ui.shadcn.com/docs/installation/vite).

## Team handoff statement

> I bootstrapped our shared frontend using React, TypeScript, and Vite. I
> configured Tailwind and shadcn/ui so we can build screens with consistent,
> editable UI components. I added strict type checking, linting, import aliases,
> a dependency lockfile, and setup documentation. The app intentionally renders
> an empty page; the generated shadcn Button is available for future work. This
> establishes the frontend foundation for our assigned pages and components.
