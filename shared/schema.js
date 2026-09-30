import { z } from 'zod';

export const leadSchema = z.object({
  businessName: z.string().trim().min(2, 'Enter your business name.').max(100),
  offering: z.string().trim().min(20, 'Describe your offering in at least 20 characters.').max(2000),
  company: z.string().trim().min(2, 'Enter the lead company.').max(100),
  contactName: z.string().trim().max(100).default(''),
  role: z.string().trim().max(100).default(''),
  industry: z.string().trim().max(100).default(''),
  context: z.string().trim().min(20, 'Add at least 20 characters of known lead context.').max(3000),
  tone: z.enum(['Professional', 'Friendly', 'Direct']),
  goal: z.enum(['Book a discovery call', 'Offer a product demo', 'Start a conversation']),
}).strict();

const draftSchema = z.object({ subject: z.string().trim().min(1).max(200), body: z.string().trim().min(1).max(4000) }).strict();
export const resultSchema = z.object({
  score: z.number().int().min(0).max(100),
  summary: z.string().trim().min(1).max(1200),
  reasons: z.array(z.string().trim().min(1).max(600)).min(1).max(5),
  missingInformation: z.array(z.string().trim().min(1).max(600)).min(1).max(5),
  email: draftSchema,
  followUps: z.array(draftSchema).length(2),
}).strict();

const text = { type: 'string' };
const draft = { type: 'object', properties: { subject: text, body: text }, required: ['subject', 'body'], additionalProperties: false };
export const responseJsonSchema = {
  type: 'object',
  properties: {
    score: { type: 'integer', minimum: 0, maximum: 100 },
    summary: text,
    reasons: { type: 'array', items: text, minItems: 1, maxItems: 5 },
    missingInformation: { type: 'array', items: text, minItems: 1, maxItems: 5 },
    email: draft,
    followUps: { type: 'array', items: draft, minItems: 2, maxItems: 2 },
  },
  required: ['score', 'summary', 'reasons', 'missingInformation', 'email', 'followUps'],
  additionalProperties: false,
};
