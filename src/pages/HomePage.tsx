import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  CheckCircle2,
  Layers,
  Cpu,
  Palette,
  Activity,
  Sparkles,
  ArrowRight
} from 'lucide-react';

const APPROVED_STACK = [
  { name: 'React', desc: 'UI library (v18.3.1)', status: 'Active' },
  { name: 'TypeScript', desc: 'Strict static type checking (v5.7.3)', status: 'Active' },
  { name: 'Vite', desc: 'Next-gen build tool & dev server (v6.1.0)', status: 'Active' },
  { name: 'Tailwind CSS', desc: 'Utility-first CSS styling engine (v3.4.17)', status: 'Active' },
  { name: 'shadcn/ui', desc: 'CVA + Tailwind component primitives', status: 'Active' },
  { name: 'Lucide React', desc: 'Accessible clean icon system (v0.475.0)', status: 'Active' },
  { name: 'React Router', desc: 'Declarative SPA client routing (v6.28.2)', status: 'Active' },
  { name: 'Zustand', desc: 'Minimal reactive client state manager', status: 'Ready' },
  { name: 'Zod', desc: 'Runtime schema validation library', status: 'Ready' },
  { name: 'Recharts', desc: 'Composable declarative charts library', status: 'Ready' },
  { name: 'Vitest', desc: 'Fast unit and component testing suite', status: 'Configured' },
  { name: 'GitHub', desc: 'Preserved repository version control', status: 'Configured' },
];

export const HomePage: React.FC = () => {
  const [clickCount, setClickCount] = useState(0);

  return (
    <div className="container max-w-5xl py-10 px-4 sm:px-6">
      {/* Hero Section */}
      <div className="mb-10 text-center space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          <Sparkles className="h-3.5 w-3.5" />
          <span>RealityCheck Architecture v1.0</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
          Module M0: Project Foundation
        </h1>
        <p className="mx-auto max-w-2xl text-muted-foreground text-sm sm:text-base leading-relaxed">
          The core architecture, design-token system, TypeScript configuration, and development tooling
          have been successfully established. M0 is ready for validation prior to commencing M1.
        </p>
      </div>

      {/* Grid of Status Cards */}
      <div className="grid gap-6 md:grid-cols-3 mb-10">
        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">Project Structure</h3>
              <p className="text-xs text-muted-foreground">Modular &amp; Scalable</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Standard directory hierarchy configured with app, components, features, engine, services, store, types, and styles.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">Design-Token System</h3>
              <p className="text-xs text-muted-foreground">HSL CSS Variables</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Full shadcn/ui compatible palette with primary, secondary, muted, card, destructive, accent, and radius tokens.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-semibold text-sm">Tooling &amp; Quality</h3>
              <p className="text-xs text-muted-foreground">Vite + TS + Vitest</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Strict TypeScript compiler settings, alias pathing (<code className="text-primary font-mono text-[11px]">@/*</code>), and Vitest test runner.
          </p>
        </div>
      </div>

      {/* Approved Stack Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden shadow-sm mb-10">
        <div className="border-b border-border bg-muted/40 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-semibold tracking-tight">Approved Technology Stack Verification</h2>
          </div>
          <span className="text-xs text-muted-foreground font-mono">12 of 12 Configured</span>
        </div>
        <div className="divide-y divide-border/60">
          <div className="grid grid-cols-12 px-6 py-2.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider bg-muted/20">
            <div className="col-span-4 sm:col-span-3">Technology</div>
            <div className="col-span-6 sm:col-span-7">Specification / Role</div>
            <div className="col-span-2 text-right">Status</div>
          </div>
          {APPROVED_STACK.map((item) => (
            <div key={item.name} className="grid grid-cols-12 px-6 py-3 text-xs items-center hover:bg-muted/30 transition-colors">
              <div className="col-span-4 sm:col-span-3 font-semibold text-foreground flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span>{item.name}</span>
              </div>
              <div className="col-span-6 sm:col-span-7 text-muted-foreground">{item.desc}</div>
              <div className="col-span-2 text-right">
                <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  {item.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive Verification Section */}
      <div className="rounded-xl border border-border bg-gradient-to-r from-card via-card to-muted/30 p-6 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="text-sm font-semibold">Component &amp; State Verification</h3>
          <p className="text-xs text-muted-foreground">
            Test interactive UI reactivity and button component variant rendering.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="default"
            size="sm"
            onClick={() => setClickCount(c => c + 1)}
            className="flex items-center gap-2"
          >
            <span>Test Interaction ({clickCount})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setClickCount(0)}
            disabled={clickCount === 0}
          >
            Reset
          </Button>
        </div>
      </div>
    </div>
  );
};
