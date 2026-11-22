// @vitest-environment node
import { describe, it, expect } from 'vitest';
import http from 'node:http';
import { GoogleGenAI } from '@google/genai';
import { isTransientGeminiError, parseGeminiError, classifyGeminiError } from '../../../services/geminiDiagnostics';

describe('Real @google/genai SDK HTTP Timeout Verification', () => {
  it('installed SDK aborts underlying HTTP request and rejects when httpOptions.timeout expires', async () => {
    let serverReceivedRequest = false;

    // Local HTTP server that simulates a hung upstream Google API
    const server = http.createServer((req) => {
      serverReceivedRequest = true;
      req.on('data', () => {});
      // Do not respond, keep socket open indefinitely
    });

    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const port = (server.address() as any).port;

    const startTime = Date.now();
    let caughtError: any;

    try {
      const ai = new GoogleGenAI({
        apiKey: 'test-key',
        httpOptions: {
          baseUrl: `http://127.0.0.1:${port}`,
          timeout: 100, // 100ms real SDK timeout
        },
      });

      await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: [{ role: 'user', parts: [{ text: 'Invest 10000' }] }],
      });
    } catch (err) {
      caughtError = err;
    } finally {
      server.close();
    }

    const elapsed = Date.now() - startTime;

    // 1. Must reject quickly (around 100ms, definitely not hanging)
    expect(caughtError).toBeDefined();
    expect(elapsed).toBeLessThan(1000);
    expect(serverReceivedRequest).toBe(true);

    // 2. Error must be recognized as genuine SDK timeout/abort
    const parsed = parseGeminiError(caughtError);
    expect(['AbortError', 'RequestTimeoutError', 'TimeoutError']).toContain(parsed.errorName);

    // 3. Must be classified as NETWORK_TIMEOUT_ERROR
    expect(classifyGeminiError(parsed)).toBe('NETWORK_TIMEOUT_ERROR');

    // 4. Must be classified as transient (retryable)
    expect(isTransientGeminiError(caughtError)).toBe(true);
  });
});
