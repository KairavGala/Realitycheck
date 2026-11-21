# RealityCheck

> AI-Powered Life & Decision Simulator — Architecture v1.0

RealityCheck simulates long-term career, financial, and life scenarios with grounded modeling, interactive sensitivity analysis, and multi-scenario comparisons.

---

## Architecture v1.0 Overview

RealityCheck is designed as a modular, local-first React Single Page Application adhering strictly to the Architecture v1.0 specification.

### Approved Technology Stack

| Layer / Role | Technology | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | React | `^18.3.1` | Declarative component UI engine |
| **Language** | TypeScript | `^5.7.3` | Strict static typing and contract safety |
| **Build & Dev Tool** | Vite | `^6.1.0` | Ultra-fast HMR and production bundling |
| **Styling** | Tailwind CSS | `^3.4.17` | Utility-first responsive design system |
| **Component Primitives** | shadcn/ui patterns | `CVA` + `clsx` | Composable accessible UI primitives |
| **Icons** | Lucide React | `^0.475.0` | Clean, modern iconography |
| **Routing** | React Router | `^6.28.2` | Declarative client-side routing |
| **State Management** | Zustand | `^5.0.3` | Lightweight modular reactive state |
| **Validation** | Zod | `^3.24.2` | Schema definition & input validation |
| **Visualization** | Recharts | `^2.15.1` | Interactive charts and visual projection |
| **Testing** | Vitest | `^3.0.5` | Fast unit and component test runner |
| **Version Control** | GitHub / Git | `git` | Repository tracking and lifecycle management |

---

## Project Structure

```
realitycheck/
├── public/                 # Static assets (favicons, manifests)
├── src/
│   ├── app/                # Application root, provider setup, routing
│   │   ├── App.tsx
│   │   ├── router.tsx
│   │   └── App.test.tsx
│   ├── components/
│   │   ├── ui/             # shadcn/ui reusable primitives (Button, etc.)
│   │   ├── layout/         # Application shell, header, navigation
│   │   └── shared/         # Cross-feature reusable components
│   ├── pages/              # Top-level page views (Home, etc.)
│   ├── features/           # Feature slices (M1+ modules)
│   │   ├── scenarios/      # Scenario builder and configuration
│   │   ├── simulation/     # Engine runner, timelines, visualizations
│   │   ├── comparison/     # Multi-scenario differential views
│   │   └── saved/          # Local persistence and scenario management
│   ├── engine/             # Grounded simulation core (M1+ modules)
│   │   ├── core/           # Mathematical formulas and step calculators
│   │   ├── models/         # Financial, career, and inflation models
│   │   └── validation/     # Mathematical invariant checking
│   ├── services/           # External integrations & API clients
│   ├── store/              # Zustand state stores
│   ├── hooks/              # Custom reusable React hooks
│   ├── types/              # Global TypeScript interfaces & schemas
│   ├── lib/                # Shared utilities (`cn`, math helpers)
│   ├── styles/             # Design-token system & global CSS
│   ├── main.tsx            # Vite DOM mount point
│   └── vite-env.d.ts       # Vite environment type declarations
├── package.json            # Manifest & dependencies
├── tsconfig.json           # Solution TypeScript configuration
├── tsconfig.app.json       # Application TypeScript configuration
├── tsconfig.node.json      # Tooling TypeScript configuration
├── vite.config.ts          # Vite build & alias configuration
├── vitest.config.ts        # Vitest test configuration
├── tailwind.config.js      # Tailwind theme & design token mappings
├── postcss.config.js       # PostCSS plugins
└── PROJECT_STATUS.md       # Architectural milestone tracker
```

---

## Getting Started

### Prerequisites

- **Node.js**: v18.0.0 or higher (v22 / v26 LTS recommended)
- **npm**: v9.0.0 or higher
- **Git**

### Installation

```bash
# Clone or navigate to the repository
cd C:\Users\kaira\Projects\realitycheck

# Install dependencies
npm install
```

### Development Scripts

```bash
# Start Vite development server (default port: 5173)
npm run dev

# Run TypeScript type check
npm run typecheck

# Run unit and component tests with Vitest
npm run test

# Run Vitest in interactive watch mode
npm run test:watch

# Build production bundle
npm run build

# Preview production build locally
npm run preview
```
