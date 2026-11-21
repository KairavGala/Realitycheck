import React from 'react';
import { LucideIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button, ButtonProps } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    to?: string;
    onClick?: () => void;
    variant?: ButtonProps['variant'];
    icon?: LucideIcon;
  };
  badge?: string;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  action,
  badge,
  className,
}) => {
  const navigate = useNavigate();

  const handleActionClick = () => {
    if (action?.onClick) {
      action.onClick();
    } else if (action?.to) {
      navigate(action.to);
    }
  };

  const ActionIcon = action?.icon;

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface/40 p-8 text-center sm:p-12',
        className
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-surface-elevated text-primary shadow-sm mb-4">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>

      {badge && (
        <span className="mb-2 inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-mono font-medium text-primary">
          {badge}
        </span>
      )}

      <h3 className="text-base font-semibold text-foreground sm:text-lg mb-1.5">
        {title}
      </h3>

      <p className="max-w-md text-sm text-muted-foreground leading-relaxed mb-6">
        {description}
      </p>

      {action && (
        <Button
          variant={action.variant || 'default'}
          size="sm"
          onClick={handleActionClick}
          className="gap-2 font-medium shadow-sm"
        >
          {ActionIcon && <ActionIcon className="h-4 w-4" />}
          <span>{action.label}</span>
        </Button>
      )}
    </div>
  );
};
