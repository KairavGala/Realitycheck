import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import React, { useState } from 'react';
import { useModalFocusTrap } from './useModalFocusTrap';

interface TestModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDestructiveAction?: () => void;
}

const TestModal: React.FC<TestModalProps> = ({ isOpen, onClose, onDestructiveAction }) => {
  const dialogRef = useModalFocusTrap(isOpen, onClose);

  if (!isOpen) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Test Modal"
      tabIndex={-1}
    >
      <h2>Modal Header</h2>
      <button type="button" onClick={onClose} aria-label="Close dialog">
        Close
      </button>
      <input type="text" placeholder="First input" aria-label="First input" />
      <button
        type="button"
        onClick={onDestructiveAction}
        aria-label="Confirm Delete"
      >
        Confirm Delete
      </button>
      <button type="button" onClick={onClose} aria-label="Cancel">
        Cancel
      </button>
    </div>
  );
};

const HostComponent: React.FC<{ onDestructiveAction?: () => void }> = ({ onDestructiveAction }) => {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open Dialog Trigger">
        Open Dialog Trigger
      </button>
      <TestModal
        isOpen={open}
        onClose={() => setOpen(false)}
        onDestructiveAction={onDestructiveAction}
      />
    </div>
  );
};

describe('useModalFocusTrap Accessibility & Focus Management', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('1. moves focus to the first focusable element inside the modal upon opening', () => {
    render(<HostComponent />);
    const trigger = screen.getByRole('button', { name: /open dialog trigger/i });
    trigger.focus();
    expect(document.activeElement).toBe(trigger);

    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(50);
    });

    const closeBtn = screen.getByRole('button', { name: /close dialog/i });
    expect(document.activeElement).toBe(closeBtn);
  });

  it('2. locks body scroll while open and restores it when closed', () => {
    render(<HostComponent />);
    const trigger = screen.getByRole('button', { name: /open dialog trigger/i });

    expect(document.body.style.overflow).toBe('');

    fireEvent.click(trigger);
    expect(document.body.style.overflow).toBe('hidden');

    const cancelBtn = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelBtn);
    expect(document.body.style.overflow).toBe('');
  });

  it('3. closes modal on Escape key without triggering destructive actions', () => {
    const destructiveMock = vi.fn();
    render(<HostComponent onDestructiveAction={destructiveMock} />);

    fireEvent.click(screen.getByRole('button', { name: /open dialog trigger/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(destructiveMock).not.toHaveBeenCalled();
  });

  it('4. traps keyboard Tab navigation within the modal boundary', () => {
    render(<HostComponent />);
    fireEvent.click(screen.getByRole('button', { name: /open dialog trigger/i }));

    act(() => {
      vi.advanceTimersByTime(50);
    });

    const closeBtn = screen.getByRole('button', { name: /close dialog/i });
    const cancelBtn = screen.getByRole('button', { name: /cancel/i });

    // Focus last element
    cancelBtn.focus();
    expect(document.activeElement).toBe(cancelBtn);

    // Tab from last element wraps to first element
    fireEvent.keyDown(window, { key: 'Tab', code: 'Tab' });
    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab from first element wraps to last element
    fireEvent.keyDown(window, { key: 'Tab', code: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(cancelBtn);
  });

  it('5. restores focus to the trigger element when the dialog is closed', () => {
    render(<HostComponent />);
    const trigger = screen.getByRole('button', { name: /open dialog trigger/i });
    trigger.focus();

    fireEvent.click(trigger);
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    const cancelBtn = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelBtn);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });
});
