import React from 'react';
import { cn } from '@/lib/utils';

export interface PageContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  fullWidth?: boolean;
}

export const PageContainer: React.FC<PageContainerProps> = ({
  children,
  className,
  fullWidth = false,
  ...props
}) => {
  return (
    <div
      className={cn(
        'w-full min-w-0 px-4 py-6 sm:px-6 sm:py-8 lg:px-8',
        !fullWidth && 'mx-auto max-w-7xl',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
