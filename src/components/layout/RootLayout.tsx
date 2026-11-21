import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Compass, Sparkles, ShieldCheck } from 'lucide-react';

export const RootLayout: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground antialiased selection:bg-primary/20">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container flex h-14 max-w-screen-2xl items-center justify-between px-4 sm:px-8">
          <div className="flex items-center gap-2">
            <Link to="/" className="flex items-center gap-2.5 font-bold tracking-tight text-foreground transition-opacity hover:opacity-85">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                <Compass className="h-4 w-4" />
              </div>
              <span className="text-lg">RealityCheck</span>
            </Link>
            <span className="ml-2 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
              M0 Foundation
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span className="hidden sm:inline">Architecture v1.0</span>
            </div>
            <div className="flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-xs font-mono text-muted-foreground shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>React 18 + Vite</span>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border/40 bg-card/50 py-6 text-center text-xs text-muted-foreground">
        <div className="container px-4">
          <p>RealityCheck — AI-Powered Life &amp; Decision Simulator &bull; Architecture v1.0 &bull; Module M0</p>
        </div>
      </footer>
    </div>
  );
};
