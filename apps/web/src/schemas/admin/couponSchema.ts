import { z } from 'zod';

export const couponSchema = z
  .object({
    code: z.string().min(1, 'Código obrigatório').toUpperCase(),
    discountType: z.enum(['percent', 'fixed']),
    discountValue: z.coerce.number().min(0.01, 'Valor obrigatório'),
    minOrder: z.coerce.number().min(0).nullable().optional(),
    maxUses: z.coerce.number().int().min(1).nullable().optional(),
    validFrom: z.string().min(1, 'Data inicial obrigatória'),
    validUntil: z.string().min(1, 'Data final obrigatória'),
  })
  .refine((data) => new Date(data.validUntil) > new Date(data.validFrom), {
    message: 'Data final deve ser posterior a data inicial',
    path: ['validUntil'],
  });

export type CouponFormData = z.infer<typeof couponSchema>;
