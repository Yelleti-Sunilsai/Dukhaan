import { z } from 'zod';

export const AIIntentTypeSchema = z.enum([
  'RECORD_SALE',
  'ADD_INVENTORY',
  'RECORD_CREDIT',
  'RECORD_PAYMENT',
  'RECORD_EXPENSE',
  'CREATE_CUSTOMER',
  'CREATE_PRODUCT',
  'ADJUST_INVENTORY',
  'QUERY_MEMORY',
]);

export type AIIntentType = z.infer<typeof AIIntentTypeSchema>;

export const ParsedEntitiesSchema = z.object({
  customer: z.string().optional(),
  product: z.string().optional(),
  productId: z.string().optional(),
  quantity: z.number().optional(),
  unit: z.string().optional(),
  amount: z.number().optional(),
  unitPrice: z.number().optional(),
  paymentMethod: z.enum(['CASH', 'UPI', 'CREDIT']).optional(),
  expenseCategory: z.string().optional(),
  notes: z.string().optional(),
  supplier: z.string().optional(),
});

export type ParsedEntities = z.infer<typeof ParsedEntitiesSchema>;

export const AIInterpretationResultSchema = z.object({
  intent: AIIntentTypeSchema,
  confidence: z.number().min(0).max(1),
  requiresConfirmation: z.boolean(),
  entities: ParsedEntitiesSchema,
  missingFields: z.array(z.string()),
  message: z.string(),
  provider: z.enum(['gemini', 'openrouter', 'fallback', 'local', 'ollama']).or(z.string()).optional(),
});

export type AIInterpretationResult = z.infer<typeof AIInterpretationResultSchema>;
