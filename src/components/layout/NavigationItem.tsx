import React from 'react';
import { NavLink } from 'react-router-dom';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface NavigationItemProps {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
  onClick?: () => void;
}

export const NavigationItem: React.FC<NavigationItemProps> = ({
  to,
  label,
  icon: Icon,
  badge,
  onClick,
}) => {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
          isActive
            ? 'bg-surface-elevated text-primary font-semibold shadow-sm'
            : 'text-muted-foreground hover:bg-surface-elevated/60 hover:text-foreground'
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* Active Accent Indicator */}
          {isActive && (
            <span
              className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-primary"
              aria-hidden="true"
            />
          )}

          <Icon
            className={cn(
              'h-4 w-4 shrink-0 transition-colors',
              isActive
                ? 'text-primary'
                : 'text-muted-foreground group-hover:text-foreground'
            )}
            aria-hidden="true"
          />

          <span className="truncate">{label}</span>

          {badge !== undefined && (
            <span
              className={cn(
                'ml-auto rounded px-1.5 py-0.5 text-[10px] font-mono font-medium',
                isActive
                  ? 'bg-primary/20 text-primary'
                  : 'bg-muted text-muted-foreground group-hover:text-foreground'
              )}
            >
              {badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
};
