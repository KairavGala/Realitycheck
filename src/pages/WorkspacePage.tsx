import React from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/shared/EmptyState';
import { LineChart, PlusCircle } from 'lucide-react';

export const WorkspacePage: React.FC = () => {
  return (
    <PageContainer>
      <PageHeader
        title="Simulation Workspace"
        description="Interactive visualization canvas, sensitivity controls, milestone adjusters, and projection timelines."
        badge={
          <span className="inline-flex items-center rounded-full border border-border bg-surface-elevated px-2.5 py-0.5 text-xs font-mono font-medium text-muted-foreground">
            Module M5
          </span>
        }
      />

      <EmptyState
        icon={LineChart}
        title="Simulation Workspace Reserved for Module M5"
        description="The shared simulation workspace provides real-time projection graphing, compound growth calculations, and sensitivity sliders. Full interactive controls will be introduced in Module M5: Simulation Workspace."
        badge="Workspace Canvas"
        action={{
          label: "Create New Model",
          to: "/create",
          icon: PlusCircle,
          variant: "default",
        }}
      />
    </PageContainer>
  );
};
