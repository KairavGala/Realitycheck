import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { routes } from '@/app/router';

afterEach(() => {
  cleanup();
});

function renderComparePage(initialEntry = '/compare') {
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

describe('Scenario Comparison Integration (Module M7)', () => {
  it('1. loads /compare with default Compound Growth model, 2 initial configurations, and empty state prompt', () => {
    renderComparePage('/compare');

    expect(screen.getByRole('heading', { level: 1, name: /scenario comparison/i })).toBeInTheDocument();
    expect(screen.getByText('Ready to Compare Scenarios')).toBeInTheDocument();
    expect(screen.getByText('2 / 4 Scenarios')).toBeInTheDocument();

    // Model tabs
    expect(screen.getByRole('button', { name: /compound growth/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /study & productivity/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /business pricing/i })).toBeInTheDocument();

    // Initial 2 configs titles
    expect(screen.getByText('Baseline')).toBeInTheDocument();
    expect(screen.getByText('Alternative A')).toBeInTheDocument();

    // Remove buttons should be disabled at min 2 configs
    const removeButtons = screen.getAllByTitle(/minimum 2 configurations required/i);
    expect(removeButtons.length).toBe(2);
    expect(removeButtons[0]).toBeDisabled();
    expect(removeButtons[1]).toBeDisabled();
  });

  it('2. supports deep-linking via query parameter (e.g. /compare?model=business-pricing)', () => {
    renderComparePage('/compare?model=business-pricing');

    expect(screen.getByRole('button', { name: /business pricing/i })).toBeInTheDocument();
    // Check for Business Pricing specific inputs
    expect(screen.getAllByLabelText(/selling price per unit/i).length).toBe(2);
    expect(screen.getAllByLabelText(/expected demand adjustment \(%\)/i).length).toBe(2);
  });

  it('3. allows switching between models and resets configurations appropriately', () => {
    renderComparePage('/compare');

    // Switch to Study & Productivity
    const studyTab = screen.getByRole('button', { name: /study & productivity/i });
    fireEvent.click(studyTab);

    expect(screen.getAllByLabelText(/daily study hours/i).length).toBe(2);
    expect(screen.getAllByLabelText(/duration \(weeks\)/i).length).toBe(2);

    // Switch to Business Pricing
    const businessTab = screen.getByRole('button', { name: /business pricing/i });
    fireEvent.click(businessTab);

    expect(screen.getAllByLabelText(/selling price per unit/i).length).toBe(2);
  });

  it('4. manages configuration limit: adds up to 4 configurations and disables Add Scenario at 4', () => {
    renderComparePage('/compare');

    const addBtn = screen.getByRole('button', { name: /add scenario/i });
    expect(screen.getByText('2 / 4 Scenarios')).toBeInTheDocument();

    // Add 3rd
    fireEvent.click(addBtn);
    expect(screen.getByText('3 / 4 Scenarios')).toBeInTheDocument();
    expect(screen.getByText('Alternative B')).toBeInTheDocument();

    // Add 4th
    fireEvent.click(addBtn);
    expect(screen.getByText('4 / 4 Scenarios')).toBeInTheDocument();
    expect(screen.getByText('Alternative C')).toBeInTheDocument();

    // 5th should be disabled
    expect(addBtn).toBeDisabled();
  });

  it('5. allows removing a configuration and enforces minimum of 2', () => {
    renderComparePage('/compare');

    const addBtn = screen.getByRole('button', { name: /add scenario/i });
    fireEvent.click(addBtn); // Now 3 configs
    expect(screen.getByText('3 / 4 Scenarios')).toBeInTheDocument();

    // Remove buttons should now be enabled
    const removeButtons = screen.getAllByTitle(/remove this configuration/i);
    expect(removeButtons.length).toBe(3);
    expect(removeButtons[2]).not.toBeDisabled();

    // Remove the 3rd config
    fireEvent.click(removeButtons[2]);
    expect(screen.getByText('2 / 4 Scenarios')).toBeInTheDocument();

    // Remove buttons should be disabled again at 2
    const remainingRemoveButtons = screen.getAllByTitle(/minimum 2 configurations required/i);
    expect(remainingRemoveButtons.length).toBe(2);
    expect(remainingRemoveButtons[0]).toBeDisabled();
    expect(remainingRemoveButtons[1]).toBeDisabled();
  });

  it('6. allows renaming scenario configurations', () => {
    renderComparePage('/compare');

    // Click rename button on the first card
    const renameButtons = screen.getAllByTitle(/rename configuration/i);
    fireEvent.click(renameButtons[0]);

    // An input textbox should now appear
    const input = screen.getByRole('textbox');
    expect(input).toHaveValue('Baseline');

    fireEvent.change(input, { target: { value: 'Conservative Plan' } });
    const saveButton = screen.getByTitle(/save name/i);
    fireEvent.click(saveButton);

    expect(screen.getByText('Conservative Plan')).toBeInTheDocument();
  });

  it('7. independently validates inputs per card and disables Run Comparison when invalid', () => {
    renderComparePage('/compare');

    const initialAmountInputs = screen.getAllByLabelText(/initial amount/i);
    // Introduce an error in Config 1
    fireEvent.change(initialAmountInputs[0], { target: { value: '-1000' } });

    expect(screen.getByText(/initial amount must be non-negative/i)).toBeInTheDocument();

    // Run Comparison button in header should be disabled
    const runBtn = screen.getByRole('button', { name: /^run comparison$/i });
    expect(runBtn).toBeDisabled();

    // Fix the error
    fireEvent.change(initialAmountInputs[0], { target: { value: '100000' } });
    expect(screen.queryByText(/initial amount must be non-negative/i)).not.toBeInTheDocument();
    expect(runBtn).not.toBeDisabled();
  });

  it('8. executes Compound Growth comparison and renders KPI table, comparison chart, and deterministic summary', () => {
    renderComparePage('/compare');

    // Run comparison
    const runBtn = screen.getByRole('button', { name: /^run comparison$/i });
    fireEvent.click(runBtn);

    // Summary view should be rendered
    expect(screen.getByText(/deterministic comparative analysis/i)).toBeInTheDocument();
    expect(screen.getByText(/projects the highest ending portfolio value/i)).toBeInTheDocument();

    // Side-by-side KPI table
    expect(screen.getByText(/side-by-side metric comparison/i)).toBeInTheDocument();
    expect(screen.getByText('Final Projected Value')).toBeInTheDocument();
    expect(screen.getByText('Total Invested Capital')).toBeInTheDocument();
    expect(screen.getByText('Compounded Growth Earned')).toBeInTheDocument();
    expect(screen.getByText('Return on Capital')).toBeInTheDocument();

    // Best badges
    expect(screen.getAllByText(/best/i).length).toBeGreaterThanOrEqual(1);

    // Comparison Chart
    expect(screen.getByText(/multi-scenario portfolio trajectory/i)).toBeInTheDocument();
  });

  it('9. executes Study & Productivity comparison and displays schedule comparison', () => {
    renderComparePage('/compare?model=study-productivity');

    const runBtn = screen.getByRole('button', { name: /^run comparison$/i });
    fireEvent.click(runBtn);

    expect(screen.getByText(/accumulates the most focused study time/i)).toBeInTheDocument();
    expect(screen.getByText('Expected Completed Hours')).toBeInTheDocument();
    expect(screen.getByText('Total Planned Target')).toBeInTheDocument();
    expect(screen.getByText('Estimated Missed Time')).toBeInTheDocument();
    expect(screen.getByText(/study hours accumulation comparison/i)).toBeInTheDocument();
  });

  it('10. executes Business Pricing comparison and displays grouped economics', () => {
    renderComparePage('/compare?model=business-pricing');

    const runBtn = screen.getByRole('button', { name: /^run comparison$/i });
    fireEvent.click(runBtn);

    expect(screen.getByText(/generates the highest monthly operating profit/i)).toBeInTheDocument();
    expect(screen.getByText('Monthly Revenue')).toBeInTheDocument();
    expect(screen.getByText('Total Monthly Costs')).toBeInTheDocument();
    expect(screen.getByText('Operating Profit / Loss')).toBeInTheDocument();
    expect(screen.getByText('Contribution Margin')).toBeInTheDocument();
    expect(screen.getByText('Break-Even Volume')).toBeInTheDocument();
    expect(screen.getByText(/monthly economic comparison \(revenue, costs, profit\)/i)).toBeInTheDocument();
  });

  it('11. marks comparison as stale when inputs are changed after running', () => {
    renderComparePage('/compare');

    const runBtn = screen.getByRole('button', { name: /^run comparison$/i });
    fireEvent.click(runBtn);

    // Not stale initially
    expect(screen.queryByText(/inputs modified/i)).not.toBeInTheDocument();

    // Modify an input on Config 2
    const monthlyInputs = screen.getAllByLabelText(/monthly contribution/i);
    fireEvent.change(monthlyInputs[1], { target: { value: '25000' } });

    // Stale indicators should appear
    expect(screen.getAllByText(/inputs modified/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/stale/i).length).toBeGreaterThanOrEqual(1);

    // Re-run clears stale state
    fireEvent.click(runBtn);
    expect(screen.queryByText(/inputs modified/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/stale/i)).not.toBeInTheDocument();
  });

  it('12. resets all configurations to defaults when Reset All is clicked', () => {
    renderComparePage('/compare');

    // Add a 3rd config
    const addBtn = screen.getByRole('button', { name: /add scenario/i });
    fireEvent.click(addBtn);
    expect(screen.getByText('3 / 4 Scenarios')).toBeInTheDocument();

    // Click Reset All
    const resetBtn = screen.getByRole('button', { name: /reset all/i });
    fireEvent.click(resetBtn);

    // Should return to 2 configs
    expect(screen.getByText('2 / 4 Scenarios')).toBeInTheDocument();
    expect(screen.getByText('Ready to Compare Scenarios')).toBeInTheDocument();
  });
});
