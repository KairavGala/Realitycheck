import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { SidebarNavigation } from './SidebarNavigation';

export interface SidebarProps {
  onNavigate?: () => void;
  className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ onNavigate, className }) => {
  return (
    <aside
      className={`flex h-full w-64 flex-col border-r border-border bg-surface text-foreground ${
        className || ''
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border/80 px-5">
        <Link
          to="/"
          onClick={onNavigate}
          className="flex items-center gap-3 transition-opacity hover:opacity-90"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 border border-primary/30 text-primary shadow-sm">
            <Compass className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-base tracking-tight text-foreground leading-none">
              RealityCheck
            </span>
            <span className="mt-1 text-[11px] font-sans text-muted-foreground leading-none">
              Decision Simulator
            </span>
          </div>
        </Link>
        <span className="rounded bg-surface-elevated px-1.5 py-0.5 font-mono text-[10px] text-primary border border-border/80">
          v1.0
        </span>
      </div>

      {/* Navigation Body */}
      <div className="flex-1 overflow-y-auto">
        <SidebarNavigation onNavigate={onNavigate} />
      </div>
    </aside>
  );
};
