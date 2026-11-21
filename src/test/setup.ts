import '@testing-library/jest-dom';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Automatically clean up DOM between tests
afterEach(() => {
  cleanup();
});

// Polyfill ResizeObserver for jsdom / Recharts tests
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
// In jsdom test environment, wrap Request to cleanly handle signal compatibility.
if (typeof globalThis.Request !== 'undefined') {
  const OriginalRequest = globalThis.Request;
  globalThis.Request = class CompatibleRequest extends OriginalRequest {
    constructor(input: any, init?: any) {
      if (init && init.signal) {
        const { signal, ...rest } = init;
        super(input, rest);
      } else {
        super(input, init);
      }
    }
  } as any;
}
