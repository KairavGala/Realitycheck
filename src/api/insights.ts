import { executeGeminiInsights } from '../features/insights/services/geminiInsightsService';
import {
  InsightsRequest,
  InsightsRequestSchema,
  SupportedInsightsModelIdEnum,
} from '../features/insights/types/insights';
import { logGeminiDiagnostic, resolveGeminiModel } from '../services/geminiDiagnostics';

/**
 * Serverless Function handler for /api/insights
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
  let body: InsightsRequest;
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
        message: 'Request body must be an object containing simulation results.',
      },
    });
  }

  // 3. Strict schema validation of input parameters
  const schemaValidation = InsightsRequestSchema.safeParse(body);
  if (!schemaValidation.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_REQUEST',
        message: 'Invalid simulation insights request parameters.',
        details: schemaValidation.error.format(),
      },
    });
  }

  const validRequest = schemaValidation.data;

  // 4. Validate scenarioId model support
  const modelValidation = SupportedInsightsModelIdEnum.safeParse(validRequest.scenarioId);
  if (!modelValidation.success) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'INVALID_MODEL_ID',
        message: `Model ID "${validRequest.scenarioId}" is not supported. Supported models: compound-growth, study-productivity, business-pricing.`,
      },
    });
  }

  // 5. Execute server-side insights generation
  try {
    const response = await executeGeminiInsights(validRequest);

    const statusCode = response.success
      ? 200
      : response.error?.code === 'API_KEY_MISSING' || response.error?.code === 'API_UNAVAILABLE'
      ? 503
      : response.error?.code === 'RATE_LIMITED'
      ? 429
      : response.error?.code === 'AUTH_ERROR'
      ? 401
      : response.error?.code === 'PERMISSION_DENIED'
      ? 403
      : response.error?.code === 'MODEL_ERROR' || response.error?.code === 'API_NOT_FOUND'
      ? 404
      : response.error?.code === 'TIMEOUT'
      ? 504
      : response.error?.code === 'INVALID_REQUEST' ||
        response.error?.code === 'INVALID_MODEL_ID' ||
        response.error?.code === 'INVALID_JSON'
      ? 400
      : 500;

    return res.status(statusCode).json(response);
  } catch (err) {
    logGeminiDiagnostic({
      endpoint: '/api/insights',
      err,
      configuredModel: resolveGeminiModel(),
      hasApiKey: Boolean(typeof process !== 'undefined' && process.env?.GEMINI_API_KEY),
      endpointType: 'insights',
    });

    // Sanitize error output - never expose internal stack traces or environment secrets
    return res.status(500).json({
      success: false,
      error: {
        code: 'GENERAL_ERROR',
        message: 'An unexpected server error occurred during analytical insights generation.',
      },
    });
  }
}
