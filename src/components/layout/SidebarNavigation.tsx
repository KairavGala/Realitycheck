import React from 'react';
import {
  LayoutDashboard,
  Compass,
  SlidersHorizontal,
  GitCompare,
  BookmarkCheck,
  Settings,
} from 'lucide-react';
import { NavigationItem } from './NavigationItem';

export interface SidebarNavigationProps {
  onNavigate?: () => void;
}

const PRIMARY_NAV_ITEMS = [
  {
    to: '/',
    label: 'Overview',
    icon: LayoutDashboard,
  },
  {
    to: '/explore',
    label: 'Explore Scenarios',
    icon: Compass,
  },
  {
    to: '/create',
    label: 'Create Simulation',
    icon: SlidersHorizontal,
  },
  {
    to: '/compare',
    label: 'Compare Scenarios',
    icon: GitCompare,
  },
  {
    to: '/saved',
    label: 'Saved Simulations',
    icon: BookmarkCheck,
  },
];

export const SidebarNavigation: React.FC<SidebarNavigationProps> = ({ onNavigate }) => {
  return (
    <div className="flex h-full flex-col justify-between">
      {/* Primary Navigation Links */}
      <nav className="space-y-1 px-3 py-4" aria-label="Main Navigation">
        <div className="mb-2 px-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground/70">
          Navigation
        </div>
        {PRIMARY_NAV_ITEMS.map((item) => (
          <NavigationItem
            key={item.to}
            to={item.to}
            label={item.label}
            icon={item.icon}
            onClick={onNavigate}
          />
        ))}
      </nav>

      {/* Bottom Navigation Section */}
      <div className="border-t border-border/80 px-3 py-4 space-y-1">
        <div className="mb-2 px-3 text-[11px] font-mono uppercase tracking-wider text-muted-foreground/70">
          System
        </div>
        <NavigationItem
          to="/settings"
          label="Settings"
          icon={Settings}
          onClick={onNavigate}
        />

        {/* Analytical Engine Status Pill */}
        <div className="mt-4 rounded-lg border border-border/60 bg-surface/50 p-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-muted-foreground">Engine</span>
            <span className="flex items-center gap-1.5 text-positive font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-positive animate-pulse" />
              v1.0 Ready
            </span>
          </div>
          <div className="mt-1 text-[11px] text-muted-foreground/80 font-sans">
            Architecture v1.0 Shell
          </div>
        </div>
      </div>
    </div>
  );
};
