import { z } from 'zod';

/**
 * Valid supported simulation models for natural-language interpretation.
 * Strictly limited to the three existing executable models in the RealityCheck platform.
 */
export const SupportedModelIdEnum = z.enum([
  'compound-growth',
  'study-productivity',
  'business-pricing',
]);
export type SupportedModelId = z.infer<typeof SupportedModelIdEnum>;

/**
 * Origin of each extracted parameter input value.
 * - 'provided': Explicitly stated or clearly specified in the user's prompt.
 * - 'default': Omitted from user prompt; safely populated from existing model defaults.
 * - 'clarification': Inferred from ambiguous or imprecise phrasing that requires user confirmation.
 */
export const InputSourceEnum = z.enum(['provided', 'default', 'clarification']);
export type InputSource = z.infer<typeof InputSourceEnum>;

/**
 * Helper to safely accept and normalize optional nullish string values to undefined.
 * Gemini and other LLMs frequently output `null` for optional JSON fields instead of omitting them.
 */
const nullishString = () =>
  z
    .string()
    .nullable()
    .optional()
    .transform((val) => (val === null ? undefined : val));

/**
 * Individual extracted input variable item.
 */
export const ExtractedInputItemSchema = z.object({
  value: z.union([z.number(), z.literal('')]),
  source: InputSourceEnum,
  label: z.string(),
  unit: nullishString(),
  originalTextSnippet: nullishString(),
});
export type ExtractedInputItem = z.infer<typeof ExtractedInputItemSchema>;

/**
 * Missing input parameter item requiring attention.
 */
export const MissingInputItemSchema = z.object({
  fieldId: z.string(),
  label: z.string(),
  description: nullishString(),
  reason: nullishString(),
  defaultValue: z
    .union([z.number(), z.string(), z.boolean()])
    .nullable()
    .optional()
    .transform((val) => (val === null ? undefined : val)),
  assignedDefault: z
    .union([z.number(), z.string(), z.boolean()])
    .nullable()
    .optional()
    .transform((val) => (val === null ? undefined : val)),
  unit: nullishString(),
  suggestedPrompt: nullishString(),
});
export type MissingInputItem = z.infer<typeof MissingInputItemSchema>;

/**
 * Ambiguous field item where user phrasing could have multiple interpretations.
 */
export const AmbiguousFieldItemSchema = z.object({
  fieldId: z.string(),
  label: nullishString(),
  userStatedValue: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((val) => (val === null ? undefined : val)),
  extractedValue: z
    .union([z.string(), z.number()])
    .nullable()
    .optional()
    .transform((val) => (val === null ? undefined : val)),
  issue: nullishString(),
  clarificationQuestion: nullishString(),
  question: nullishString(),
});
export type AmbiguousFieldItem = z.infer<typeof AmbiguousFieldItemSchema>;

/**
 * Complete structured interpretation response contract.
 * Strictly validated before being accepted into the frontend state.
 */
export const ScenarioInterpretationSchema = z.object({
  selectedModelId: SupportedModelIdEnum,
  confidence: z.number().min(0).max(1),
  interpretationSummary: z.string().min(1),
  extractedInputs: z.record(z.string(), ExtractedInputItemSchema),
  missingInputs: z
    .array(MissingInputItemSchema)
    .nullable()
    .optional()
    .transform((val) => val ?? []),
  ambiguousFields: z
    .array(AmbiguousFieldItemSchema)
    .nullable()
    .optional()
    .transform((val) => val ?? []),
  assumptions: z
    .array(z.string())
    .nullable()
    .optional()
    .transform((val) => val ?? []),
  clarificationQuestions: z
    .array(z.string())
    .nullable()
    .optional()
    .transform((val) => val ?? []),
});
export type ScenarioInterpretation = z.infer<typeof ScenarioInterpretationSchema>;

/**
 * Request payload sent to the server-side interpretation endpoint.
 */
export interface InterpretationRequest {
  prompt: string;
  preferredModelId?: SupportedModelId;
}

export type InterpretationErrorCode =
  | 'EMPTY_PROMPT'
  | 'PROMPT_TOO_LONG'
  | 'API_KEY_MISSING'
  | 'AUTH_ERROR'
  | 'PERMISSION_DENIED'
  | 'MODEL_ERROR'
  | 'API_UNAVAILABLE'
  | 'API_NOT_FOUND'
  | 'SERVER_ERROR'
  | 'GATEWAY_ERROR'
  | 'RATE_LIMITED'
  | 'TIMEOUT'
  | 'SCHEMA_VALIDATION_ERROR'
  | 'UNSUPPORTED_MODEL'
  | 'INVALID_MODEL_ID'
  | 'INVALID_JSON'
  | 'INVALID_REQUEST'
  | 'GENERAL_ERROR';

/**
 * Server response envelope returned by /api/interpret.
 */
export interface InterpretationResponse {
  success: boolean;
  interpretation?: ScenarioInterpretation;
  error?: {
    code: InterpretationErrorCode;
    message: string;
    details?: unknown;
  };
}
