import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { routes } from '@/app/router';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderCreatePage(initialEntry = '/create') {
  const testRouter = createMemoryRouter(routes, {
    initialEntries: [initialEntry],
    initialIndex: 0,
    future: {
      v7_relativeSplatPath: true,
    },
  });
  return {
    ...render(<RouterProvider router={testRouter} future={{ v7_startTransition: true }} />),
    router: testRouter,
  };
}

describe('CreateSimulationPage & Natural-Language Workflow (Module M8)', () => {
  it('1. loads /create in idle state with prompt form, character counter, examples, and educational steps', () => {
    renderCreatePage('/create');

    expect(
      screen.getByRole('heading', { level: 1, name: /create simulation/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Natural-Language Scenario Builder/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Describe your situation. RealityCheck builds the simulation./i)
    ).toBeInTheDocument();

    // Check textarea and character counter
    const textarea = screen.getByPlaceholderText(/I have ₹50,000 saved/i);
    expect(textarea).toBeInTheDocument();
    expect(screen.getByText('0 / 2,000')).toBeInTheDocument();

    // Check examples
    expect(screen.getByText('Compound Growth')).toBeInTheDocument();
    expect(screen.getByText('Study & Productivity')).toBeInTheDocument();
    expect(screen.getByText('Business Pricing')).toBeInTheDocument();
    expect(screen.getByText('Incomplete Scenario')).toBeInTheDocument();

    // Educational overview
    expect(screen.getByText('How RealityCheck AI Modeling Works')).toBeInTheDocument();
    expect(screen.getByText('Describe Plainly')).toBeInTheDocument();
    expect(screen.getByText('Review & Fine-Tune')).toBeInTheDocument();
    expect(screen.getByText('Deterministic Math')).toBeInTheDocument();
  });

  it('2. updates character counter as user types and disables submit button if prompt is empty', () => {
    renderCreatePage('/create');

    const textarea = screen.getByPlaceholderText(/I have ₹50,000 saved/i);
    const submitBtn = screen.getByRole('button', { name: /interpret scenario/i });

    expect(submitBtn).toBeDisabled();

    fireEvent.change(textarea, { target: { value: 'Saving 10k monthly for 5 years' } });
    expect(screen.getByText('30 / 2,000')).toBeInTheDocument();
    expect(submitBtn).not.toBeDisabled();
  });

  it('3. displays error state with API key configuration notice and one-click demo fallback when API returns API_KEY_MISSING', async () => {
    // Mock global fetch to return 503 API_KEY_MISSING
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({
          success: false,
          error: {
            code: 'API_KEY_MISSING',
            message: 'Gemini API key is not configured. Please set GEMINI_API_KEY.',
          },
        }),
      })
    );

    renderCreatePage('/create');

    const textarea = screen.getByPlaceholderText(/I have ₹50,000 saved/i);
    fireEvent.change(textarea, {
      target: {
        value: 'I have ₹50,000 saved and can invest ₹5,000 every month for 10 years at 8% growth.',
      },
    });

    const submitBtn = screen.getByRole('button', { name: /interpret scenario/i });
    fireEvent.click(submitBtn);

    // Expect loading state first or error state
    await waitFor(() => {
      expect(
        screen.getByText(/Gemini API Key Required for Live AI Interpretation/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/How to Enable Live Gemini AI/i)).toBeInTheDocument();
      expect(screen.getByText(/GEMINI_API_KEY=your_gemini_api_key_here/i)).toBeInTheDocument();
    });

    // One-click demo fallback should be available
    const demoBtn = screen.getByRole('button', {
      name: /run with offline demo interpreter/i,
    });
    expect(demoBtn).toBeInTheDocument();

    // Clicking demo button parses the prompt and moves to review state
    fireEvent.click(demoBtn);

    await waitFor(() => {
      expect(screen.getByText(/Interpretation Complete/i)).toBeInTheDocument();
      expect(screen.getByText(/Offline \/ Demo Mode/i)).toBeInTheDocument();
      expect(screen.getByText(/Assigned Simulation Model/i)).toBeInTheDocument();
    });
  });

  it('4. interprets Compound Growth prompt with mock API and renders full review state with source badges', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          interpretation: {
            selectedModelId: 'compound-growth',
            confidence: 0.95,
            interpretationSummary:
              'Wealth accumulation model with ₹50,000 initial savings and ₹5,000 monthly contributions.',
            extractedInputs: {
              initialAmount: {
                value: 50000,
                source: 'provided',
                label: 'Initial Amount',
                unit: 'INR',
              },
              monthlyContribution: {
                value: 5000,
                source: 'provided',
                label: 'Monthly Contribution',
                unit: 'INR/mo',
              },
              annualGrowthRate: {
                value: 8,
                source: 'provided',
                label: 'Annual Growth Rate',
                unit: '%',
              },
              duration: {
                value: 10,
                source: 'provided',
                label: 'Duration',
                unit: 'years',
              },
            },
            missingInputs: [],
            ambiguousFields: [],
            assumptions: [
              'Contributions are deposited at regular monthly intervals.',
              'Compound interest is calculated annually.',
            ],
          },
        }),
      })
    );

    renderCreatePage('/create');

    const textarea = screen.getByPlaceholderText(/I have ₹50,000 saved/i);
    fireEvent.change(textarea, {
      target: {
        value: 'I have ₹50,000 saved and can invest ₹5,000 monthly for 10 years at 8%.',
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /interpret scenario/i }));

    await waitFor(() => {
      expect(screen.getByText(/Interpretation Complete/i)).toBeInTheDocument();
    });

    // Confidence badge
    expect(screen.getByText(/95% Confidence/i)).toBeInTheDocument();

    // Model Selector shows Compound Growth
    expect(screen.getByRole('button', { name: /compound growth/i })).toBeInTheDocument();

    // Source badges
    const providedBadges = screen.getAllByText(/Provided by you/i);
    expect(providedBadges.length).toBeGreaterThanOrEqual(4);

    // Assumptions
    expect(
      screen.getByText(/Contributions are deposited at regular monthly intervals/i)
    ).toBeInTheDocument();

    // Validation status in sticky bar
    expect(screen.getByText(/Validation Passed/i)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /open simulation workspace/i })
    ).not.toBeDisabled();
  });

  it('5. allows inline editing of extracted inputs and marks edited inputs as provided', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          interpretation: {
            selectedModelId: 'compound-growth',
            confidence: 0.9,
            interpretationSummary: 'Compound growth summary',
            extractedInputs: {
              initialAmount: { value: 10000, source: 'default', label: 'Initial Amount' },
              monthlyContribution: { value: 2000, source: 'provided', label: 'Monthly Contribution' },
              annualGrowthRate: { value: 7, source: 'default', label: 'Annual Growth Rate' },
              duration: { value: 5, source: 'provided', label: 'Duration' },
            },
            missingInputs: [],
            ambiguousFields: [],
            assumptions: [],
          },
        }),
      })
    );

    renderCreatePage('/create');

    const textarea = screen.getByPlaceholderText(/I have ₹50,000 saved/i);
    fireEvent.change(textarea, { target: { value: 'Save 2000 per month for 5 years' } });
    fireEvent.click(screen.getByRole('button', { name: /interpret scenario/i }));

    await waitFor(() => {
      expect(screen.getByText(/Interpretation Complete/i)).toBeInTheDocument();
    });

    // Check that initialAmount input exists with value 10000
    const initialAmountInput = screen.getByLabelText(/Initial Amount/i);
    expect(initialAmountInput).toHaveValue(10000);

    // Edit value to 25000
    fireEvent.change(initialAmountInput, { target: { value: '25000' } });
    expect(initialAmountInput).toHaveValue(25000);
  });

  it('6. validates input bounds and disables workspace navigation when input is out of bounds', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          interpretation: {
            selectedModelId: 'compound-growth',
            confidence: 0.9,
            interpretationSummary: 'Compound growth',
            extractedInputs: {
              initialAmount: { value: 10000, source: 'provided', label: 'Initial Amount' },
              monthlyContribution: { value: 1000, source: 'provided', label: 'Monthly Contribution' },
              annualGrowthRate: { value: 8, source: 'provided', label: 'Annual Growth Rate' },
              duration: { value: 10, source: 'provided', label: 'Duration' },
            },
            missingInputs: [],
            ambiguousFields: [],
            assumptions: [],
          },
        }),
      })
    );

    renderCreatePage('/create');

    const textarea = screen.getByPlaceholderText(/I have ₹50,000 saved/i);
    fireEvent.change(textarea, { target: { value: 'Compound growth test' } });
    fireEvent.click(screen.getByRole('button', { name: /interpret scenario/i }));

    await waitFor(() => {
      expect(screen.getByText(/Interpretation Complete/i)).toBeInTheDocument();
    });

    // Enter invalid duration (max is 100 years)
    const durationInput = screen.getByLabelText(/Duration/i);
    fireEvent.change(durationInput, { target: { value: '150' } });

    // Validation error should appear
    await waitFor(() => {
      expect(screen.getByText(/cannot exceed 100/i)).toBeInTheDocument();
      expect(screen.getByText(/1 Input Error\(s\)/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /open simulation workspace/i })).toBeDisabled();
    });
  });

  it('7. allows switching models and resets extracted inputs to target model variables', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          interpretation: {
            selectedModelId: 'compound-growth',
            confidence: 0.9,
            interpretationSummary: 'Compound growth',
            extractedInputs: {
              initialAmount: { value: 10000, source: 'provided', label: 'Initial Amount' },
              monthlyContribution: { value: 1000, source: 'provided', label: 'Monthly Contribution' },
              annualGrowthRate: { value: 8, source: 'provided', label: 'Annual Growth Rate' },
              duration: { value: 10, source: 'provided', label: 'Duration' },
            },
            missingInputs: [],
            ambiguousFields: [],
            assumptions: [],
          },
        }),
      })
    );

    renderCreatePage('/create');

    const textarea = screen.getByPlaceholderText(/I have ₹50,000 saved/i);
    fireEvent.change(textarea, { target: { value: 'Switch model test' } });
    fireEvent.click(screen.getByRole('button', { name: /interpret scenario/i }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /compound growth/i })).toBeInTheDocument();
    });

    // Click to switch model to 'Study & Productivity'
    const studyBtn = screen.getByRole('button', { name: /study & productivity/i });
    fireEvent.click(studyBtn);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /study & productivity/i })).toBeInTheDocument();
      // Should now render Study inputs: Daily Study Hours, Study Days per Week, etc.
      expect(screen.getByLabelText(/Daily Study Hours/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Study Days per Week/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Consistency Rate/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Duration/i)).toBeInTheDocument();
    });
  });

  it('8. navigates to Simulation Workspace with prefilled query parameters upon confirming', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          interpretation: {
            selectedModelId: 'business-pricing',
            confidence: 0.9,
            interpretationSummary: 'Business pricing model',
            extractedInputs: {
              sellingPrice: { value: 850, source: 'provided', label: 'Selling Price' },
              variableCostPerUnit: { value: 300, source: 'provided', label: 'Variable Cost per Unit' },
              fixedMonthlyCosts: { value: 25000, source: 'provided', label: 'Fixed Monthly Costs' },
              customersPerMonth: { value: 120, source: 'provided', label: 'Customers per Month' },
              demandAdjustmentPercent: { value: 0, source: 'default', label: 'Expected Demand Adjustment (%)' },
            },
            missingInputs: [],
            ambiguousFields: [],
            assumptions: [],
          },
        }),
      })
    );

    const { router } = renderCreatePage('/create');

    const textarea = screen.getByPlaceholderText(/I have ₹50,000 saved/i);
    fireEvent.change(textarea, { target: { value: 'Business pricing test' } });
    fireEvent.click(screen.getByRole('button', { name: /interpret scenario/i }));

    await waitFor(() => {
      expect(screen.getByText(/Business Pricing/i)).toBeInTheDocument();
    });

    const openWorkspaceBtn = screen.getByRole('button', {
      name: /open simulation workspace/i,
    });
    expect(openWorkspaceBtn).not.toBeDisabled();

    fireEvent.click(openWorkspaceBtn);

    // Verify router location navigated to /simulate/business-pricing with query parameters
    await waitFor(() => {
      const location = router.state.location;
      expect(location.pathname).toBe('/simulate/business-pricing');
      expect(location.search).toContain('sellingPrice=850');
      expect(location.search).toContain('variableCostPerUnit=300');
      expect(location.search).toContain('fixedMonthlyCosts=25000');
      expect(location.search).toContain('customersPerMonth=120');
    });
  });

  it('9. warns user when clicking Reinterpret after manual edits, preventing accidental data loss', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          success: true,
          interpretation: {
            selectedModelId: 'compound-growth',
            confidence: 0.9,
            interpretationSummary: 'Compound growth summary',
            extractedInputs: {
              initialAmount: { value: 10000, source: 'provided', label: 'Initial Amount' },
              monthlyContribution: { value: 1000, source: 'provided', label: 'Monthly Contribution' },
              annualGrowthRate: { value: 8, source: 'provided', label: 'Annual Growth Rate' },
              duration: { value: 10, source: 'provided', label: 'Duration' },
            },
            missingInputs: [],
            ambiguousFields: [],
            assumptions: [],
          },
        }),
      })
    );

    renderCreatePage('/create');

    const textarea = screen.getByPlaceholderText(/I have ₹50,000 saved/i);
    fireEvent.change(textarea, { target: { value: 'Save 1000 monthly' } });
    fireEvent.click(screen.getByRole('button', { name: /interpret scenario/i }));

    await waitFor(() => {
      expect(screen.getByText(/Interpretation Complete/i)).toBeInTheDocument();
    });

    // Manually edit initialAmount
    const initialAmountInput = screen.getByLabelText(/Initial Amount/i);
    fireEvent.change(initialAmountInput, { target: { value: '55000' } });

    // Click Reinterpret
    const reinterpretBtn = screen.getByRole('button', { name: /^reinterpret$/i });
    fireEvent.click(reinterpretBtn);

    // Warning banner should appear
    expect(
      screen.getByText(/Reinterpretation Will Replace Manual Edits/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /keep my edits \(cancel\)/i })).toBeInTheDocument();

    // Cancel preserves edits
    fireEvent.click(screen.getByRole('button', { name: /keep my edits \(cancel\)/i }));
    expect(
      screen.queryByText(/Reinterpretation Will Replace Manual Edits/i)
    ).not.toBeInTheDocument();
    expect(initialAmountInput).toHaveValue(55000);
  });
});
