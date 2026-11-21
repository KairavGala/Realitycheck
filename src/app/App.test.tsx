import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { routes } from './router';

afterEach(() => {
  cleanup();
});

function renderApp(initialEntry = '/') {
  const testRouter = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
    initialIndex: 0,
    future: {
      v7_relativeSplatPath: true,
    },
  });
  return render(
    <RouterProvider router={testRouter} future={{ v7_startTransition: true }} />
  );
}

describe('RealityCheck Dashboard & Scenario Library (M2)', () => {
  /* ------------------- Dashboard / Overview Tests ------------------- */
  it('renders Dashboard Overview with WelcomeSection, QuickCreateInput, FeaturedScenarios, and HowItWorks', () => {
    renderApp('/');

    // Welcome hero
    expect(
      screen.getByText(/Ground your life & financial decisions in mathematical reality/i)
    ).toBeInTheDocument();

    // Quick create input
    expect(
      screen.getByPlaceholderText(/Describe a decision you want to explore/i)
    ).toBeInTheDocument();

    // Featured Scenarios section
    expect(screen.getByText('Featured Scenarios')).toBeInTheDocument();
    expect(screen.getByText('Compound Growth')).toBeInTheDocument();
    expect(screen.getByText('Study & Productivity')).toBeInTheDocument();
    expect(screen.getByText('Business Pricing')).toBeInTheDocument();

    // How it works
    expect(screen.getByText('How RealityCheck Works')).toBeInTheDocument();
    expect(screen.getByText('Describe a Situation')).toBeInTheDocument();
    expect(screen.getByText('Adjust Variables')).toBeInTheDocument();

    // Recent simulations empty state
    expect(screen.getByText('No Recent Simulations Found')).toBeInTheDocument();
  });

  it('submits QuickCreateInput and navigates to Create Simulation with prompt', async () => {
    renderApp('/');

    const input = screen.getByPlaceholderText(/Describe a decision you want to explore/i);
    fireEvent.change(input, { target: { value: 'Switching to freelancing' } });

    const submitBtn = screen.getByRole('button', { name: /start modeling/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText(/Natural-Language Hypothesis Submitted/i)).toBeInTheDocument();
      expect(screen.getByText(/"Switching to freelancing"/i)).toBeInTheDocument();
    });
  });

  /* ------------------- Scenario Preview Modal Tests ------------------- */
  it('opens and closes ScenarioPreview modal with full details', async () => {
    renderApp('/');

    // Click 'Explore Scenario' on Compound Growth (exact match)
    const cardExploreButtons = screen.getAllByRole('button', { name: /^explore scenario$/i });
    fireEvent.click(cardExploreButtons[0]);

    // Modal should open
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole('heading', { name: 'Compound Growth' })).toBeInTheDocument();
    expect(within(dialog).getByText(/What this scenario explores/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Model Variables & Inputs/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Underlying Assumptions/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Scope & Limitations/i)).toBeInTheDocument();

    // Close modal
    const closeBtn = within(dialog).getByRole('button', { name: /close preview/i });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('navigates from ScenarioPreview modal to Create Simulation with selected template', async () => {
    renderApp('/');

    const cardExploreButtons = screen.getAllByRole('button', { name: /^explore scenario$/i });
    fireEvent.click(cardExploreButtons[0]); // Compound Growth

    const dialog = await screen.findByRole('dialog');
    const configureBtn = within(dialog).getByRole('button', { name: /configure this simulation/i });
    fireEvent.click(configureBtn);

    await waitFor(() => {
      expect(screen.getByText(/Active Scenario Template Selected/i)).toBeInTheDocument();
      expect(screen.getByText(/Compound Growth \(Finance\)/i)).toBeInTheDocument();
      expect(screen.getByText('Initial amount ($)')).toBeInTheDocument();
    });
  });

  /* ------------------- Explore Scenarios Library Tests ------------------- */
  it('renders Explore Scenarios page with search and category filters', () => {
    renderApp('/explore');

    expect(screen.getByRole('heading', { level: 1, name: 'Explore Scenarios' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/search scenarios by title/i)).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /all scenarios/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /finance/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /education & productivity/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /business/i })).toBeInTheDocument();

    // All 3 scenarios should be displayed
    expect(screen.getByText('Compound Growth')).toBeInTheDocument();
    expect(screen.getByText('Study & Productivity')).toBeInTheDocument();
    expect(screen.getByText('Business Pricing')).toBeInTheDocument();
  });

  it('filters scenarios by category tabs', async () => {
    renderApp('/explore');

    // Click 'Finance' category
    const financeTab = screen.getByRole('tab', { name: /finance/i });
    fireEvent.click(financeTab);

    // Only Finance scenarios should be shown
    expect(screen.getByText('Compound Growth')).toBeInTheDocument();
    expect(screen.queryByText('Study & Productivity')).not.toBeInTheDocument();
    expect(screen.queryByText('Business Pricing')).not.toBeInTheDocument();

    // Click 'Business' category
    const businessTab = screen.getByRole('tab', { name: /business/i });
    fireEvent.click(businessTab);

    expect(screen.getByText('Business Pricing')).toBeInTheDocument();
    expect(screen.queryByText('Compound Growth')).not.toBeInTheDocument();
  });

  it('filters scenarios dynamically by search input', async () => {
    renderApp('/explore');

    const searchInput = screen.getByPlaceholderText(/search scenarios by title/i);
    fireEvent.change(searchInput, { target: { value: 'study' } });

    expect(screen.getByText('Study & Productivity')).toBeInTheDocument();
    expect(screen.queryByText('Compound Growth')).not.toBeInTheDocument();
    expect(screen.queryByText('Business Pricing')).not.toBeInTheDocument();
  });

  it('shows empty search state when query has no matches and resets filters', async () => {
    renderApp('/explore');

    const searchInput = screen.getByPlaceholderText(/search scenarios by title/i);
    fireEvent.change(searchInput, { target: { value: 'nonexistent-scenario-xyz' } });

    expect(screen.getByText('No Scenarios Match Your Search')).toBeInTheDocument();

    // Click Reset Search & Filters
    const resetBtn = screen.getByRole('button', { name: /reset search & filters/i });
    fireEvent.click(resetBtn);

    // Should restore all 3 scenarios
    expect(screen.getByText('Compound Growth')).toBeInTheDocument();
    expect(screen.getByText('Study & Productivity')).toBeInTheDocument();
    expect(screen.getByText('Business Pricing')).toBeInTheDocument();
  });

  /* ------------------- Preserved M1 Navigation Tests ------------------- */
  it('preserves M1 navigation shell, settings, and workspace routes', () => {
    renderApp('/');

    const nav = screen.getByRole('navigation', { name: /main navigation/i });
    expect(within(nav).getByRole('link', { name: /^overview$/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /^explore scenarios$/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /^compare scenarios$/i })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: /^saved simulations$/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^settings$/i })).toBeInTheDocument();
  });
});
