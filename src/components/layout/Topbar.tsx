import React from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { Menu, Plus, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface TopbarProps {
  onOpenMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, { title: string; category?: string }> = {
  '/': { title: 'Overview', category: 'Dashboard' },
  '/explore': { title: 'Explore Scenarios', category: 'Scenarios' },
  '/create': { title: 'Create Simulation', category: 'Simulation' },
  '/compare': { title: 'Compare Scenarios', category: 'Analysis' },
  '/saved': { title: 'Saved Simulations', category: 'Library' },
  '/settings': { title: 'Settings', category: 'Preferences' },
  '/workspace': { title: 'Simulation Workspace', category: 'Canvas' },
};

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const getRouteInfo = () => {
    if (ROUTE_TITLES[location.pathname]) {
      return ROUTE_TITLES[location.pathname];
    }
    if (location.pathname.startsWith('/simulate')) {
      return { title: 'Simulation Workspace', category: 'Workspace' };
    }
    return {
      title: 'RealityCheck',
      category: 'System',
    };
  };

  const currentRouteInfo = getRouteInfo();

  const handleQuickCreate = () => {
    navigate('/create');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full shrink-0 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      {/* Left: Mobile Toggle & Breadcrumb / Page Title */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface-elevated text-muted-foreground hover:text-foreground lg:hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Breadcrumb & Title */}
        <div className="flex flex-col">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Link to="/" className="hover:text-foreground transition-colors">
              RealityCheck
            </Link>
            {currentRouteInfo.category && (
              <>
                <ChevronRight className="h-3 w-3 text-muted-foreground/60" />
                <span>{currentRouteInfo.category}</span>
              </>
            )}
          </nav>
          <div
            role="heading"
            aria-level={2}
            className="text-sm font-semibold tracking-tight text-foreground sm:text-base"
          >
            {currentRouteInfo.title}
          </div>
        </div>
      </div>

      {/* Right: Quick-Create Action */}
      <div className="flex items-center gap-3">
        <Button
          onClick={handleQuickCreate}
          size="sm"
          className="h-9 gap-1.5 font-medium shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">New Simulation</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>
    </header>
  );
};
