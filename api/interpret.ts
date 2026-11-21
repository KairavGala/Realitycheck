import { executeGeminiInterpretation } from '../src/features/natural-language/services/geminiService';
import { InterpretationRequest, SupportedModelIdEnum } from '../src/features/natural-language/types/interpretation';

/**
 * Vercel Serverless Function handler for /api/interpret
 */
export default async function handler(req: any, res: any) {
  // 1. Only accept POST requests
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).json({
      success: false,
      error: {
        code: 'METHOD_NOT_ALLOWED',
        message: 'Only POST requests are supported.',
      },
    });
  }

  // 2. Parse JSON body safely
  let body: InterpretationRequest;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Request body must be valid JSON.',
      },
    });
  }

  if (!body || typeof body !== 'object') {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: 'Request body must be an object containing a prompt.',
      },
    });
  }

  // 3. Validate prompt presence and length before calling Gemini
  const prompt = body.prompt;
  if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'EMPTY_PROMPT',
        message: 'Please provide a description of your hypothetical scenario.',
      },
    });
  }

  const trimmed = prompt.trim();
  if (trimmed.length > 2000) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'PROMPT_TOO_LONG',
        message: 'Scenario description exceeds the 2,000 character limit. Please shorten your prompt.',
      },
    });
  }

  // 4. Validate preferredModelId if provided
  if (body.preferredModelId !== undefined && body.preferredModelId !== null) {
    const modelValidation = SupportedModelIdEnum.safeParse(body.preferredModelId);
    if (!modelValidation.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INVALID_MODEL_ID',
          message: `Model ID "${body.preferredModelId}" is not supported. Supported models: compound-growth, study-productivity, business-pricing.`,
        },
      });
    }
  }

  // 5. Execute server-side interpretation
  try {
    const response = await executeGeminiInterpretation({
      prompt: trimmed,
      preferredModelId: body.preferredModelId,
    });

    const statusCode = response.success
      ? 200
      : response.error?.code === 'API_KEY_MISSING'
      ? 503
      : response.error?.code === 'EMPTY_PROMPT' || response.error?.code === 'PROMPT_TOO_LONG' || response.error?.code === 'INVALID_MODEL_ID'
      ? 400
      : response.error?.code === 'RATE_LIMITED'
      ? 429
      : 500;

    return res.status(statusCode).json(response);
  } catch (error: any) {
    // Sanitize error output - never expose internal stack traces or environment secrets
    return res.status(500).json({
      success: false,
      error: {
        code: 'GENERAL_ERROR',
        message: 'An unexpected server error occurred during scenario interpretation.',
      },
    });
  }
}
