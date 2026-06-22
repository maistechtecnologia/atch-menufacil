import { z } from 'zod';

export const loyaltySchema = z.object({
  name: z.string().min(1, 'Nome obrigatório'),
  description: z.string().optional(),
  pointsRequired: z.coerce.number().int().min(1, 'Pontos obrigatórios'),
  rewardType: z.enum(['discountPercent', 'discountFixed', 'freeProduct']),
  rewardValue: z.coerce.number().min(0.01, 'Valor obrigatório'),
  isActive: z.boolean().optional().default(true),
  maxRedemptionsPerCustomer: z.coerce.number().int().min(0).optional().default(0),
  cooldownHours: z.coerce.number().int().min(0).optional().default(24),
  expirationHours: z.coerce.number().int().min(1).optional().default(72),
});

export type LoyaltyFormData = z.infer<typeof loyaltySchema>;
