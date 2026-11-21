import { useEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'button:not([disabled]):not([aria-hidden="true"])',
  '[href]',
  'input:not([disabled]):not([type="hidden"]):not([aria-hidden="true"])',
  'select:not([disabled]):not([aria-hidden="true"])',
  'textarea:not([disabled]):not([aria-hidden="true"])',
  '[tabindex]:not([tabindex="-1"]):not([aria-hidden="true"])',
].join(', ');

export interface UseModalFocusTrapOptions {
  /**
   * Optional custom selector for the element to focus on open.
   * If not provided, prefers `[autofocus]` or the first focusable element.
   */
  initialFocusSelector?: string;
}

/**
 * Custom hook to trap focus within modal dialogs, handle Escape dismissal,
 * prevent body scroll, and restore focus to trigger upon close.
 */
export function useModalFocusTrap(
  isOpen: boolean,
  onClose?: () => void,
  options: UseModalFocusTrapOptions = {}
) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    // 1. Save currently active element to restore focus on close
    previousActiveElement.current = document.activeElement as HTMLElement | null;

    // 2. Lock body scroll
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // 3. Move focus inside the dialog after render
    const timer = setTimeout(() => {
      if (!dialogRef.current) return;

      if (options.initialFocusSelector) {
        const customEl = dialogRef.current.querySelector<HTMLElement>(options.initialFocusSelector);
        if (customEl && typeof customEl.focus === 'function') {
          customEl.focus();
          return;
        }
      }

      const autoFocusEl = dialogRef.current.querySelector<HTMLElement>('[autofocus]');
      if (autoFocusEl && typeof autoFocusEl.focus === 'function') {
        autoFocusEl.focus();
        return;
      }

      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (focusable.length > 0 && typeof focusable[0].focus === 'function') {
        focusable[0].focus();
      } else {
        dialogRef.current.focus();
      }
    }, 20);

    // 4. Handle Tab focus trap and Escape key
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (onClose) {
          e.preventDefault();
          e.stopPropagation();
          onClose();
        }
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter(
          (el) =>
            !el.hasAttribute('disabled') &&
            el.getAttribute('aria-hidden') !== 'true' &&
            el.style.display !== 'none' &&
            el.style.visibility !== 'hidden'
        );

        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !dialogRef.current.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = originalOverflow;

      // 5. Restore focus to the trigger element
      if (previousActiveElement.current && document.contains(previousActiveElement.current)) {
        try {
          previousActiveElement.current.focus();
        } catch {
          // Ignore focus errors on teardown
        }
      }
    };
  }, [isOpen, onClose, options.initialFocusSelector]);

  return dialogRef;
}
