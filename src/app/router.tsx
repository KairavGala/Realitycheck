import { createBrowserRouter, Navigate, RouteObject } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { OverviewPage } from '@/pages/OverviewPage';
import { ExplorePage } from '@/pages/ExplorePage';
import { CreateSimulationPage } from '@/pages/CreateSimulationPage';
import { ComparePage } from '@/pages/ComparePage';
import { SavedPage } from '@/pages/SavedPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { SimulationWorkspacePage } from '@/pages/SimulationWorkspacePage';

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <OverviewPage />,
      },
      {
        path: 'explore',
        element: <ExplorePage />,
      },
      {
        path: 'create',
        element: <CreateSimulationPage />,
      },
      {
        path: 'simulate/:scenarioId',
        element: <SimulationWorkspacePage />,
      },
      {
        path: 'simulate',
        element: <Navigate to="/simulate/compound-growth" replace />,
      },
      {
        path: 'compare',
        element: <ComparePage />,
      },
      {
        path: 'saved',
        element: <SavedPage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      {
        path: 'workspace',
        element: <SimulationWorkspacePage />,
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
];

export const router = createBrowserRouter(routes);
