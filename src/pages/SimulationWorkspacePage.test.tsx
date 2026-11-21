import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { routes } from '@/app/router';
import { savedSimulationRepository } from '@/features/saved';
import { runSimulation } from '@/engine';

beforeEach(async () => {
  await savedSimulationRepository.clear();
  vi.restoreAllMocks();
});

afterEach(() => {
  cleanup();
});

function renderWorkspace(initialEntry = '/simulate/compound-growth') {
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

describe('Simulation Workspace Integration (Modules M5 & M6)', () => {
  /* =========================================================================
     COMPOUND GROWTH TESTS (M5)
     ========================================================================= */
  describe('Compound Growth Workspace', () => {
    it('1. loads the workspace route with breadcrumbs, title, category and controls', () => {
      renderWorkspace('/simulate/compound-growth');

      expect(screen.getByRole('heading', { level: 1, name: /compound growth/i })).toBeInTheDocument();
      expect(screen.getByText('Finance')).toBeInTheDocument();
      expect(screen.getAllByText('Ready to Simulate').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByRole('button', { name: /back to explore/i })).toBeInTheDocument();

      expect(screen.getByText('Launch Your Compound Growth Simulation')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /run default simulation/i })).toBeInTheDocument();
    });

    it('2. handles unknown scenario routes gracefully', () => {
      renderWorkspace('/simulate/non-existent-scenario');
      expect(screen.getByText('Unknown Scenario')).toBeInTheDocument();
      expect(screen.getByText(/The scenario ID "non-existent-scenario" was not found/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /return to scenario library/i })).toBeInTheDocument();
    });

    it('3. validates input constraints inline and prevents invalid execution', () => {
      renderWorkspace('/simulate/compound-growth');

      const initialInput = screen.getByLabelText(/initial amount/i);
      const rateInput = screen.getByLabelText(/annual growth rate/i);
      const durationInput = screen.getByLabelText(/investment duration/i);

      fireEvent.change(initialInput, { target: { value: '-500' } });
      expect(screen.getByText(/must be non-negative/i)).toBeInTheDocument();

      fireEvent.change(rateInput, { target: { value: '-105' } });
      expect(screen.getByText(/must be greater than -100%/i)).toBeInTheDocument();

      fireEvent.change(durationInput, { target: { value: '0' } });
      expect(screen.getByText(/duration must be positive/i)).toBeInTheDocument();

      const runBtn = screen.getByRole('button', { name: /^run simulation$/i });
      expect(runBtn).toBeDisabled();
    });

    it('4. executes simulation on Run and renders complete results, metrics, chart, table, and assumptions', () => {
      renderWorkspace('/simulate/compound-growth');

      const runBtn = screen.getByRole('button', { name: /^run simulation$/i });
      fireEvent.click(runBtn);

      expect(screen.getByText('Simulation Active')).toBeInTheDocument();
      expect(screen.getByText('Final Projected Portfolio Value')).toBeInTheDocument();
      expect(screen.getByText(/₹3,81,838/)).toBeInTheDocument();

      expect(screen.getByText('Total Contributions')).toBeInTheDocument();
      expect(screen.getByText(/₹2,50,000/)).toBeInTheDocument();

      expect(screen.getByText('Portfolio Value Trajectory')).toBeInTheDocument();
      expect(screen.getByText('Yearly Projection Schedule')).toBeInTheDocument();
      expect(screen.getByText('Model Assumptions')).toBeInTheDocument();
    });

    it('5. visibly marks results as outdated when inputs are edited after execution', () => {
      renderWorkspace('/simulate/compound-growth');

      fireEvent.click(screen.getByRole('button', { name: /^run simulation$/i }));
      expect(screen.getByText('Simulation Active')).toBeInTheDocument();

      const initialInput = screen.getByLabelText(/initial amount/i);
      fireEvent.change(initialInput, { target: { value: '50000' } });

      expect(screen.getAllByText('Inputs Modified').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Outdated Projection View')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /re-run simulation/i })).toBeInTheDocument();
    });
  });

  /* =========================================================================
     STUDY & PRODUCTIVITY TESTS (M6)
     ========================================================================= */
  describe('Study & Productivity Workspace', () => {
    it('6. loads Study & Productivity workspace with correct defaults and controls', () => {
      renderWorkspace('/simulate/study-productivity');

      expect(screen.getByRole('heading', { level: 1, name: /study & productivity/i })).toBeInTheDocument();
      expect(screen.getByText('Education & Productivity')).toBeInTheDocument();

      const dailyHours = screen.getByLabelText(/daily study hours/i) as HTMLInputElement;
      const daysPerWeek = screen.getByLabelText(/study days per week/i) as HTMLInputElement;
      const consistency = screen.getByLabelText(/adherence consistency rate/i) as HTMLInputElement;
      const duration = screen.getByLabelText(/projection duration/i) as HTMLInputElement;

      expect(dailyHours.value).toBe('4');
      expect(daysPerWeek.value).toBe('6');
      expect(consistency.value).toBe('80');
      expect(duration.value).toBe('12');
    });

    it('7. validates Study & Productivity boundaries inline', () => {
      renderWorkspace('/simulate/study-productivity');

      const dailyHours = screen.getByLabelText(/daily study hours/i);
      const daysPerWeek = screen.getByLabelText(/study days per week/i);
      const consistency = screen.getByLabelText(/adherence consistency rate/i);

      fireEvent.change(dailyHours, { target: { value: '0' } });
      expect(screen.getByText(/daily study hours must be greater than 0/i)).toBeInTheDocument();

      fireEvent.change(daysPerWeek, { target: { value: '9' } });
      expect(screen.getByText(/must be a whole integer from 1 to 7/i)).toBeInTheDocument();

      fireEvent.change(consistency, { target: { value: '110' } });
      expect(screen.getByText(/must be between 0% and 100%/i)).toBeInTheDocument();

      const runBtn = screen.getByRole('button', { name: /^run simulation$/i });
      expect(runBtn).toBeDisabled();
    });

    it('8. executes Study & Productivity simulation and renders hero hours, chart, and weekly schedule', () => {
      renderWorkspace('/simulate/study-productivity');

      const runBtn = screen.getByRole('button', { name: /^run simulation$/i });
      fireEvent.click(runBtn);

      expect(screen.getByText('Simulation Active')).toBeInTheDocument();
      expect(screen.getByText('Expected Completed Study Hours')).toBeInTheDocument();
      // 230.4 hrs in hero metric and table
      expect(screen.getAllByText(/230\.4 hrs/).length).toBeGreaterThanOrEqual(1);

      expect(screen.getByText('Total Planned Target')).toBeInTheDocument();
      expect(screen.getAllByText(/288 hrs/).length).toBeGreaterThanOrEqual(1);

      expect(screen.getByText('Estimated Missed Time')).toBeInTheDocument();
      expect(screen.getAllByText(/57\.6 hrs/).length).toBeGreaterThanOrEqual(1);

      expect(screen.getByText('Study Hours Accumulation Trajectory')).toBeInTheDocument();
      expect(screen.getByText('Weekly Study Schedule Projection')).toBeInTheDocument();
    });
  });

  /* =========================================================================
     BUSINESS PRICING TESTS (M6)
     ========================================================================= */
  describe('Business Pricing Workspace', () => {
    it('9. loads Business Pricing workspace with correct defaults and controls', () => {
      renderWorkspace('/simulate/business-pricing');

      expect(screen.getByRole('heading', { level: 1, name: /business pricing/i })).toBeInTheDocument();
      expect(screen.getByText('Business')).toBeInTheDocument();

      const priceInput = screen.getByLabelText(/selling price per unit/i) as HTMLInputElement;
      const custInput = screen.getByLabelText(/expected units sold/i) as HTMLInputElement;
      const vcInput = screen.getByLabelText(/variable cost per unit/i) as HTMLInputElement;
      const fcInput = screen.getByLabelText(/monthly fixed costs/i) as HTMLInputElement;
      const demandInput = screen.getByLabelText(/expected demand adjustment/i) as HTMLInputElement;

      expect(priceInput.value).toBe('500');
      expect(custInput.value).toBe('100');
      expect(vcInput.value).toBe('200');
      expect(fcInput.value).toBe('15000');
      expect(demandInput.value).toBe('0');
    });

    it('10. executes Business Pricing simulation and renders profit in INR, margins, break-even, and breakdown table', () => {
      renderWorkspace('/simulate/business-pricing');

      const runBtn = screen.getByRole('button', { name: /^run simulation$/i });
      fireEvent.click(runBtn);

      expect(screen.getByText('Simulation Active')).toBeInTheDocument();
      expect(screen.getByText('Estimated Monthly Operating Profit / Loss')).toBeInTheDocument();
      // Profit is +₹15,000
      expect(screen.getAllByText(/\+₹15,000/).length).toBeGreaterThanOrEqual(1);

      expect(screen.getAllByText('Gross Monthly Revenue').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/₹50,000/).length).toBeGreaterThanOrEqual(1);

      expect(screen.getAllByText('Total Operating Costs').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/₹35,000/).length).toBeGreaterThanOrEqual(1);

      expect(screen.getAllByText(/Break-Even Customer Volume/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/50 units/).length).toBeGreaterThanOrEqual(1);

      expect(screen.getByText('Monthly Cost & Revenue Structure')).toBeInTheDocument();
      expect(screen.getByText('Unit Economics & Cost Structure Breakdown')).toBeInTheDocument();
    });

    it('11. displays warning when variable cost meets or exceeds selling price', () => {
      renderWorkspace('/simulate/business-pricing');

      const priceInput = screen.getByLabelText(/selling price per unit/i);
      const vcInput = screen.getByLabelText(/variable cost per unit/i);

      fireEvent.change(priceInput, { target: { value: '300' } });
      fireEvent.change(vcInput, { target: { value: '400' } });

      expect(
        screen.getByText(/Unit variable cost meets or exceeds selling price/i)
      ).toBeInTheDocument();
    });
  });

  /* =========================================================================
     STATE ISOLATION & SCENARIO SWITCHING
     ========================================================================= */
  describe('State Isolation', () => {
    it('12. ensures switching between scenario routes does not leak state', () => {
      const { unmount } = renderWorkspace('/simulate/study-productivity');
      expect(screen.getByLabelText(/daily study hours/i)).toBeInTheDocument();
      unmount();

      renderWorkspace('/simulate/business-pricing');
      expect(screen.getByLabelText(/selling price per unit/i)).toBeInTheDocument();
      expect(screen.queryByLabelText(/daily study hours/i)).not.toBeInTheDocument();
    });
  });

  /* =========================================================================
     AI INSIGHTS WORKSPACE INTEGRATION (M9)
     ========================================================================= */
  describe('AI Insights Workspace Integration (Module M9)', () => {
    it('13. renders AI Insights section upon simulation execution and generates offline insights', async () => {
      renderWorkspace('/simulate/compound-growth');

      // Before execution, insights section is not rendered
      expect(screen.queryByText('AI Analytical Insights')).not.toBeInTheDocument();

      // Execute simulation
      fireEvent.click(screen.getByRole('button', { name: /^run simulation$/i }));

      // Insights section should now be visible in ready state
      expect(screen.getByText('AI Analytical Insights')).toBeInTheDocument();
      expect(screen.getByText('Ready to Generate Analytical Insights')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /analyze with ai/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /use offline mode/i })).toBeInTheDocument();

      // Click Use Offline Mode
      fireEvent.click(screen.getByRole('button', { name: /use offline mode/i }));

      // Deterministic insights should render
      expect(await screen.findByText('Deterministic Offline Analysis')).toBeInTheDocument();
      expect(screen.getByText('Key Outcome Drivers')).toBeInTheDocument();
      expect(screen.getByText('Bounded Sensitivity Matrix')).toBeInTheDocument();
      expect(screen.getByText('What-If Scenarios & Tradeoffs')).toBeInTheDocument();
      expect(screen.getByText('Modeling Assumptions & Limitations')).toBeInTheDocument();
    });
  });

  /* =========================================================================
     SAVED SIMULATION PERSISTENCE INTEGRATION (M10)
     ========================================================================= */
  describe('Saved Simulation Workspace Integration (Module M10)', () => {
    it('14. allows saving an active simulation via modal dialog', async () => {
      renderWorkspace('/simulate/compound-growth');

      // Before execution, save button is disabled
      const initialSaveBtn = screen.getByRole('button', { name: /save simulation/i });
      expect(initialSaveBtn).toBeDisabled();

      // Execute simulation
      fireEvent.click(screen.getByRole('button', { name: /^run simulation$/i }));

      // Save button is now enabled
      const saveBtn = screen.getByRole('button', { name: /save simulation/i });
      expect(saveBtn).not.toBeDisabled();

      // Open save dialog
      fireEvent.click(saveBtn);
      expect(screen.getByRole('heading', { level: 3, name: /Save (Simulation|to Session Memory)/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/simulation name/i)).toBeInTheDocument();

      const nameInput = screen.getByLabelText(/simulation name/i);
      fireEvent.change(nameInput, { target: { value: 'My 10-Year Growth Plan' } });

      const descInput = screen.getByLabelText(/description/i);
      fireEvent.change(descInput, { target: { value: 'Base conservative case' } });

      // Click Confirm Save inside the dialog
      const dialog = screen.getByRole('dialog');
      const confirmSaveBtn = within(dialog).getByRole('button', {
        name: /Save (Simulation|to Session Memory)/i,
      });
      fireEvent.click(confirmSaveBtn);

      // Verify success notification and repository record
      await waitFor(async () => {
        expect(
          screen.getByText(/Simulation "My 10-Year Growth Plan" (successfully )?saved/i)
        ).toBeInTheDocument();
      });

      const records = await savedSimulationRepository.list();
      expect(records.length).toBe(1);
      expect(records[0].name).toBe('My 10-Year Growth Plan');
      expect(records[0].scenarioId).toBe('compound-growth');
    });

    it('15. loads a saved simulation snapshot from savedId without auto-rerun and handles outdated state', async () => {
      const studyInputs = {
        dailyStudyHours: 6,
        studyDaysPerWeek: 5,
        consistencyRate: 90,
        durationWeeks: 8,
      };
      const runRes = runSimulation('study-productivity', studyInputs);

      const saved = await savedSimulationRepository.create({
        name: 'Custom Study Plan',
        description: 'Focused sprint',
        scenarioId: 'study-productivity',
        scenarioTitle: 'Study & Productivity',
        inputs: studyInputs,
        result: runRes.result!,
      });

      // Navigate to workspace with savedId
      renderWorkspace(`/simulate/study-productivity?savedId=${saved.id}`);

      // Verify inputs and snapshot restored
      await waitFor(() => {
        expect(screen.getByText('Saved: Custom Study Plan')).toBeInTheDocument();
      });

      expect(screen.getByDisplayValue('6')).toBeInTheDocument(); // dailyStudyHours
      expect(screen.getByDisplayValue('5')).toBeInTheDocument(); // studyDaysPerWeek
      expect(screen.getByDisplayValue('90')).toBeInTheDocument(); // consistencyRate
      expect(screen.getByDisplayValue('8')).toBeInTheDocument(); // durationWeeks

      // Results snapshot is displayed
      expect(await screen.findByText('Expected Completed Study Hours')).toBeInTheDocument();

      // Save button shows "Update Saved" and is enabled
      const updateBtn = screen.getByRole('button', { name: /update saved/i });
      expect(updateBtn).not.toBeDisabled();

      // Now modify an input
      const hoursInput = screen.getByLabelText(/daily study hours/i);
      fireEvent.change(hoursInput, { target: { value: '8' } });

      // Outdated state triggered
      expect(screen.getAllByText('Inputs Modified').length).toBeGreaterThanOrEqual(1);
      // Save button disabled while outdated
      expect(screen.getByRole('button', { name: /update saved/i })).toBeDisabled();

      // Re-run simulation
      fireEvent.click(screen.getByRole('button', { name: /re-run simulation/i }));

      // Save button re-enabled
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /update saved/i })).not.toBeDisabled();
      });
    });
  });
});
