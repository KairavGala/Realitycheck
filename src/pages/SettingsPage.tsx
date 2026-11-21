import React, { useState } from 'react';
import { PageContainer } from '@/components/layout/PageContainer';
import { PageHeader } from '@/components/layout/PageHeader';
import { Sliders, DollarSign, Database, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';

export const SettingsPage: React.FC = () => {
  const [currency, setCurrency] = useState('USD');
  const [inflationBaseline, setInflationBaseline] = useState('3.0');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <PageContainer>
      <PageHeader
        title="Settings"
        description="Configure simulation calculation defaults, financial units, baseline macroeconomic assumptions, and display preferences."
        badge={
          <span className="inline-flex items-center rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-mono font-medium text-primary">
            Preferences
          </span>
        }
      />

      <div className="space-y-6 max-w-3xl">
        {/* Financial Baselines Section */}
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4 border-b border-border/60 pb-3">
            <DollarSign className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-semibold text-foreground">Economic &amp; Currency Defaults</h2>
              <p className="text-xs text-muted-foreground">Standardized currencies and macro inflators used across models.</p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="currency-select" className="block text-xs font-medium text-foreground mb-1.5">
                Default Currency Code
              </label>
              <select
                id="currency-select"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full sm:w-64 rounded-lg border border-border bg-surface-elevated px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="USD">USD ($) — United States Dollar</option>
                <option value="EUR">EUR (€) — Euro</option>
                <option value="GBP">GBP (£) — British Pound</option>
                <option value="CAD">CAD ($) — Canadian Dollar</option>
                <option value="INR">INR (₹) — Indian Rupee</option>
                <option value="JPY">JPY (¥) — Japanese Yen</option>
              </select>
            </div>

            <div>
              <label htmlFor="inflation-input" className="block text-xs font-medium text-foreground mb-1.5">
                Baseline Long-term Inflation Rate (% annual)
              </label>
              <div className="flex items-center gap-3">
                <input
                  id="inflation-input"
                  type="number"
                  step="0.1"
                  min="0"
                  max="15"
                  value={inflationBaseline}
                  onChange={(e) => setInflationBaseline(e.target.value)}
                  className="w-32 rounded-lg border border-border bg-surface-elevated px-3 py-2 font-mono text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <span className="text-xs text-muted-foreground font-mono">% p.a. default</span>
              </div>
            </div>
          </div>
        </div>

        {/* Display & Typography Section */}
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4 border-b border-border/60 pb-3">
            <Sliders className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-base font-semibold text-foreground">Analytical Interface Styling</h2>
              <p className="text-xs text-muted-foreground">Typography and layout configurations.</p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-2">
              <div>
                <span className="font-medium text-foreground block">Technical Monospace Numerals</span>
                <span className="text-xs text-muted-foreground">Render financial and time projections in JetBrains Mono</span>
              </div>
              <span className="rounded bg-surface-elevated px-2 py-1 font-mono text-xs text-positive border border-border">
                Enabled
              </span>
            </div>

            <div className="flex items-center justify-between py-2 border-t border-border/40">
              <div>
                <span className="font-medium text-foreground block">Analytical Dark Theme</span>
                <span className="text-xs text-muted-foreground">Approved RealityCheck Architecture v1.0 theme palette</span>
              </div>
              <span className="rounded bg-surface-elevated px-2 py-1 font-mono text-xs text-primary border border-border">
                #0B0D12
              </span>
            </div>
          </div>
        </div>

        {/* Storage Info Section */}
        <div className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-3">
            <Database className="h-5 w-5 text-muted-foreground" />
            <div>
              <h2 className="text-base font-semibold text-foreground">Storage Model</h2>
              <p className="text-xs text-muted-foreground">Local-first privacy architecture</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            RealityCheck operates entirely client-side. Simulation inputs, models, and computed milestones remain strictly stored in local browser state and will not be sent to external servers without explicit user request.
          </p>
        </div>

        {/* Action Button */}
        <div className="flex items-center gap-3 pt-2">
          <Button onClick={handleSave} className="gap-2">
            {savedSuccess ? (
              <>
                <Check className="h-4 w-4 text-positive" />
                <span>Preferences Saved</span>
              </>
            ) : (
              <span>Save Settings</span>
            )}
          </Button>
        </div>
      </div>
    </PageContainer>
  );
};
