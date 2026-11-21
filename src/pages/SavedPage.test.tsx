import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { routes } from '@/app/router';
import { savedSimulationRepository } from '@/features/saved';
import { setIndexedDBDisabledForTesting } from '@/features/saved/services/database';
import { runSimulation } from '@/engine';

afterEach(async () => {
  setIndexedDBDisabledForTesting(false);
  cleanup();
});

function renderSavedPage(initialEntry = '/saved') {
  const testRouter = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
    initialIndex: 0,
    future: {
      v7_relativeSplatPath: true,
    },
  });
  return {
    router: testRouter,
    ...render(
      <RouterProvider router={testRouter} future={{ v7_startTransition: true }} />
    ),
  };
}

describe('Saved Simulations Library Page (Module M10)', () => {
  beforeEach(async () => {
    await savedSimulationRepository.clear();
    vi.restoreAllMocks();
  });

  it('1. displays empty state when no saved simulations exist', async () => {
    renderSavedPage();

    expect(await screen.findByText('No Saved Simulations Yet')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Simulations you save from the workspace will be stored locally in IndexedDB, completely private and available offline.'
      )
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /explore scenarios/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /import backup/i })).toBeInTheDocument();
  });

  it('2. renders saved simulation cards when records exist', async () => {
    const cgRes = runSimulation('compound-growth', {
      initialAmount: 25000,
      monthlyContribution: 5000,
      annualGrowthRate: 12,
      duration: 20,
    });

    await savedSimulationRepository.create({
      name: 'Early Retirement Strategy',
      description: 'Monthly SIP compounding plan',
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      inputs: {
        initialAmount: 25000,
        monthlyContribution: 5000,
        annualGrowthRate: 12,
        duration: 20,
      },
      result: cgRes.result!,
    });

    renderSavedPage();

    expect(await screen.findByText('Early Retirement Strategy')).toBeInTheDocument();
    expect(screen.getByText('Monthly SIP compounding plan')).toBeInTheDocument();
    expect(screen.getAllByText('Compound Growth').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /open workspace/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /duplicate simulation/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /delete simulation/i })).toBeInTheDocument();
  });

  it('3. filters saved simulations by search query and shows no-match empty state', async () => {
    const cgRes = runSimulation('compound-growth', {
      initialAmount: 1000,
      monthlyContribution: 100,
      annualGrowthRate: 8,
      duration: 5,
    });
    const spRes = runSimulation('study-productivity', {
      dailyStudyHours: 5,
      studyDaysPerWeek: 6,
      consistencyRate: 85,
      durationWeeks: 24,
    });

    await savedSimulationRepository.create({
      name: 'Alpha Plan',
      description: 'First plan',
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      inputs: { initialAmount: 1000, monthlyContribution: 100, annualGrowthRate: 8, duration: 5 },
      result: cgRes.result!,
    });

    await savedSimulationRepository.create({
      name: 'Beta Exam Prep',
      description: 'Gate 2027 prep',
      scenarioId: 'study-productivity',
      scenarioTitle: 'Study & Productivity',
      inputs: { dailyStudyHours: 5, studyDaysPerWeek: 6, consistencyRate: 85, durationWeeks: 24 },
      result: spRes.result!,
    });

    renderSavedPage();

    expect(await screen.findByText('Alpha Plan')).toBeInTheDocument();
    expect(screen.getByText('Beta Exam Prep')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/search saved simulations/i);
    fireEvent.change(searchInput, { target: { value: 'Alpha' } });

    expect(screen.getByText('Alpha Plan')).toBeInTheDocument();
    expect(screen.queryByText('Beta Exam Prep')).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'NonexistentSearchTerm' } });
    expect(screen.getByText('No matching simulations found')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reset filters/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(screen.getByText('Alpha Plan')).toBeInTheDocument();
    expect(screen.getByText('Beta Exam Prep')).toBeInTheDocument();
  });

  it('4. filters saved simulations by model category tab', async () => {
    const cgRes = runSimulation('compound-growth', {
      initialAmount: 1000,
      monthlyContribution: 100,
      annualGrowthRate: 8,
      duration: 5,
    });
    const bpRes = runSimulation('business-pricing', {
      sellingPrice: 500,
      customersPerMonth: 100,
      variableCostPerUnit: 200,
      fixedMonthlyCosts: 15000,
      demandAdjustmentPercent: 0,
    });

    await savedSimulationRepository.create({
      name: 'Growth Sim',
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      inputs: { initialAmount: 1000, monthlyContribution: 100, annualGrowthRate: 8, duration: 5 },
      result: cgRes.result!,
    });

    await savedSimulationRepository.create({
      name: 'Pricing Sim',
      scenarioId: 'business-pricing',
      scenarioTitle: 'Business Pricing',
      inputs: {
        sellingPrice: 500,
        customersPerMonth: 100,
        variableCostPerUnit: 200,
        fixedMonthlyCosts: 15000,
        demandAdjustmentPercent: 0,
      },
      result: bpRes.result!,
    });

    renderSavedPage();

    expect(await screen.findByText('Growth Sim')).toBeInTheDocument();
    expect(screen.getByText('Pricing Sim')).toBeInTheDocument();

    // Click "Business Pricing" tab button
    const pricingTab = screen.getByRole('button', { name: /business pricing/i });
    fireEvent.click(pricingTab);

    expect(screen.getByText('Pricing Sim')).toBeInTheDocument();
    expect(screen.queryByText('Growth Sim')).not.toBeInTheDocument();
  });

  it('5. allows duplicating a simulation record', async () => {
    const cgRes = runSimulation('compound-growth', {
      initialAmount: 10000,
      monthlyContribution: 1000,
      annualGrowthRate: 7,
      duration: 10,
    });

    await savedSimulationRepository.create({
      name: 'Original Portfolio',
      description: 'Base scenario',
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      inputs: { initialAmount: 10000, monthlyContribution: 1000, annualGrowthRate: 7, duration: 10 },
      result: cgRes.result!,
    });

    renderSavedPage();

    expect(await screen.findByText('Original Portfolio')).toBeInTheDocument();

    const duplicateBtn = screen.getByRole('button', { name: /duplicate simulation/i });
    fireEvent.click(duplicateBtn);

    expect(await screen.findByText('Copy of Original Portfolio')).toBeInTheDocument();

    const allRecords = await savedSimulationRepository.list();
    expect(allRecords.length).toBe(2);
  });

  it('6. deletes a simulation after modal confirmation', async () => {
    const cgRes = runSimulation('compound-growth', {
      initialAmount: 1000,
      monthlyContribution: 100,
      annualGrowthRate: 8,
      duration: 5,
    });

    await savedSimulationRepository.create({
      name: 'Simulation To Delete',
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      inputs: { initialAmount: 1000, monthlyContribution: 100, annualGrowthRate: 8, duration: 5 },
      result: cgRes.result!,
    });

    renderSavedPage();

    expect(await screen.findByText('Simulation To Delete')).toBeInTheDocument();

    const deleteBtn = screen.getByRole('button', { name: /delete simulation/i });
    fireEvent.click(deleteBtn);

    expect(screen.getByText('Delete Saved Simulation?')).toBeInTheDocument();
    expect(screen.getByText(/This action cannot be undone/i)).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');
    const confirmDeleteBtn = within(dialog).getByRole('button', { name: /^delete simulation$/i });
    fireEvent.click(confirmDeleteBtn);

    await waitFor(() => {
      expect(screen.queryByText('Simulation To Delete')).not.toBeInTheDocument();
      expect(screen.getByText('No Saved Simulations Yet')).toBeInTheDocument();
    });

    const all = await savedSimulationRepository.list();
    expect(all.length).toBe(0);
  });

  it('7. allows editing simulation name and description from the library', async () => {
    const cgRes = runSimulation('compound-growth', {
      initialAmount: 1000,
      monthlyContribution: 100,
      annualGrowthRate: 8,
      duration: 5,
    });

    await savedSimulationRepository.create({
      name: 'Initial Name',
      description: 'Initial description',
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      inputs: { initialAmount: 1000, monthlyContribution: 100, annualGrowthRate: 8, duration: 5 },
      result: cgRes.result!,
    });

    renderSavedPage();

    expect(await screen.findByText('Initial Name')).toBeInTheDocument();

    const editBtn = screen.getByRole('button', { name: /edit name and notes/i });
    fireEvent.click(editBtn);

    expect(screen.getByText('Edit Simulation Details')).toBeInTheDocument();

    const nameInput = screen.getByLabelText(/simulation name/i);
    const descInput = screen.getByLabelText(/description/i);

    fireEvent.change(nameInput, { target: { value: 'Renamed Simulation' } });
    fireEvent.change(descInput, { target: { value: 'Updated description note' } });

    const saveChangesBtn = screen.getByRole('button', { name: /save changes/i });
    fireEvent.click(saveChangesBtn);

    expect(await screen.findByText('Renamed Simulation')).toBeInTheDocument();
    expect(screen.getByText('Updated description note')).toBeInTheDocument();
  });

  it('8. displays prominent warning banner and Session Only badges when IndexedDB is unavailable', async () => {
    setIndexedDBDisabledForTesting(true);

    const cgRes = runSimulation('compound-growth', {
      initialAmount: 1000,
      monthlyContribution: 100,
      annualGrowthRate: 8,
      duration: 5,
    });

    await savedSimulationRepository.create({
      name: 'Temporary Memory Simulation',
      scenarioId: 'compound-growth',
      scenarioTitle: 'Compound Growth',
      inputs: { initialAmount: 1000, monthlyContribution: 100, annualGrowthRate: 8, duration: 5 },
      result: cgRes.result!,
    });

    renderSavedPage();

    expect(await screen.findByText('Temporary Memory Simulation')).toBeInTheDocument();
    expect(
      screen.getByText('Persistent Storage Unavailable — Temporary Session Storage Active')
    ).toBeInTheDocument();
    expect(
      screen.getByText(/will be permanently lost when this tab or browser is closed or refreshed/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Temporary Session Memory')).toBeInTheDocument();
    expect(screen.getByText('Session Only')).toBeInTheDocument();
  });
});
